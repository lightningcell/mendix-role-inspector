// Mendix Role Inspector Content Script

function getRoleInfo() {
  const info = {
    roles: [],
    pageInfo: null,
    error: null
  };

  try {
    const bodyElement = document.body;
    if (bodyElement && bodyElement.classList) {
      const classList = Array.from(bodyElement.classList);
      
      info.roles = classList
        .filter(className => className.startsWith('role-'))
        .map(className => className.replace('role-', ''))
        .filter(role => role.length > 0);
    }

    // Get page information
    info.pageInfo = getPageInfo();

    if (info.roles.length === 0) {
      info.error = chrome.i18n ? chrome.i18n.getMessage('roleNotFound') : "Role information not found";
    }

  } catch (error) {
    const errorMsg = chrome.i18n ? chrome.i18n.getMessage('error') : "Error";
    info.error = `${errorMsg}: ${error.message}`;
  }

  return info;
}

function getPageInfo() {
  const pageInfo = {
    page: null,
    module: null
  };

  try {
    // Method 1: Check for Mendix-specific data attributes
    const mendixPageElement = document.querySelector('[data-mendix-page]');
    if (mendixPageElement) {
      pageInfo.page = mendixPageElement.getAttribute('data-mendix-page');
    }

    const mendixModuleElement = document.querySelector('[data-mendix-module]');
    if (mendixModuleElement) {
      pageInfo.module = mendixModuleElement.getAttribute('data-mendix-module');
    }

    // Method 2: Check for title or specific elements that might contain page name
    if (!pageInfo.page) {
      const titleElement = document.querySelector('title');
      if (titleElement && titleElement.textContent) {
        // Extract potential page name from title
        const title = titleElement.textContent.trim();
        if (title && title !== 'Mendix') {
          pageInfo.page = title;
        }
      }
    }

    // Method 3: Check for breadcrumb or navigation elements
    if (!pageInfo.page) {
      const breadcrumbs = document.querySelectorAll('.mx-navigation-breadcrumb, .breadcrumb, [class*="breadcrumb"]');
      if (breadcrumbs.length > 0) {
        const lastBreadcrumb = breadcrumbs[breadcrumbs.length - 1];
        if (lastBreadcrumb.textContent) {
          pageInfo.page = lastBreadcrumb.textContent.trim();
        }
      }
    }

    // Method 4: Check for specific Mendix page indicators in URL or DOM
    if (!pageInfo.module) {
      // Try to extract module from URL
      const url = window.location.href;
      const moduleMatch = url.match(/\/p\/([^\/]+)/);
      if (moduleMatch) {
        pageInfo.module = moduleMatch[1];
      }
    }

    // Method 5: Check for specific DOM elements that contain page/module info
    const pageElements = document.querySelectorAll('[class*="page"], [class*="Page"], [id*="page"], [id*="Page"]');
    if (!pageInfo.page && pageElements.length > 0) {
      for (const element of pageElements) {
        const className = element.className;
        const pageMatch = className.match(/page[_-]?([a-zA-Z0-9_-]+)/i);
        if (pageMatch && pageMatch[1]) {
          pageInfo.page = pageMatch[1].replace(/[_-]/g, ' ');
          break;
        }
      }
    }

    // Clean up the values
    if (pageInfo.page) {
      pageInfo.page = pageInfo.page.replace(/\s+/g, ' ').trim();
    }
    if (pageInfo.module) {
      pageInfo.module = pageInfo.module.replace(/\s+/g, ' ').trim();
    }

  } catch (error) {
    console.warn('Error getting page info:', error);
  }

  return pageInfo;
}

function sendRoleInfoToPopup() {
  const roleInfo = getRoleInfo();
  
  chrome.runtime.sendMessage({
    type: 'ROLE_INFO',
    data: roleInfo
  });
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'GET_ROLE_INFO') {
    const roleInfo = getRoleInfo();
    sendResponse(roleInfo);
  }
});

let lastRoles = [];
function checkForRoleChanges() {
  const currentInfo = getRoleInfo();
  const currentRoles = JSON.stringify(currentInfo.roles);
  
  if (currentRoles !== JSON.stringify(lastRoles)) {
    lastRoles = currentInfo.roles;
    sendRoleInfoToPopup();
  }
}


setTimeout(() => {
  sendRoleInfoToPopup();
}, 1000);
