// Mendix Role Inspector Content Script

function getRoleInfo() {
  const info = {
    roles: [],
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

    if (info.roles.length === 0) {
      info.error = chrome.i18n ? chrome.i18n.getMessage('roleNotFound') : "Role information not found";
    }

  } catch (error) {
    const errorMsg = chrome.i18n ? chrome.i18n.getMessage('error') : "Error";
    info.error = `${errorMsg}: ${error.message}`;
  }

  return info;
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
