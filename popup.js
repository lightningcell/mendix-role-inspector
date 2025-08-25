// Mendix Role Inspector Popup Script

document.addEventListener('DOMContentLoaded', async function() {
  // Preload messages for better performance
  await I18n.preloadMessages();
  
  // Initialize internationalization
  initializeI18n();
  
  const loadingDiv = document.getElementById('loading');
  const errorDiv = document.getElementById('error');
  const errorMessage = document.getElementById('error-message');
  const mendixInfoDiv = document.getElementById('mendix-info');
  const rolesContainer = document.getElementById('roles-container');
  const refreshBtn = document.getElementById('refresh-btn');
  const roleSearch = document.getElementById('role-search');
  const pageInfoContainer = document.getElementById('page-info-container');

  let allRoles = [];
  let filteredRoles = [];
  let pageInfo = null;

  // Initialize internationalization
  function initializeI18n() {
    // Set document language
    document.documentElement.lang = I18n.getCurrentLanguage();
    
    // Set RTL direction if needed
    if (I18n.isRTL()) {
      document.documentElement.dir = 'rtl';
    }
    
    // Localize all elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(element => {
      const key = element.getAttribute('data-i18n');
      element.textContent = __(key);
    });
    
    // Localize placeholder attributes
    document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
      const key = element.getAttribute('data-i18n-placeholder');
      element.placeholder = __(key);
    });
    
    // Localize title attributes
    document.querySelectorAll('[data-i18n-title]').forEach(element => {
      const key = element.getAttribute('data-i18n-title');
      element.title = __(key);
    });

    // Initialize language selector
    initializeLanguageSelector();
    
    // Initialize tabs
    initializeTabs();
  }

  async function initializeLanguageSelector() {
    const languageSelect = document.getElementById('language-select');
    
    // Wait for language manager to be available
    let attempts = 0;
    while (!window.languageManager && attempts < 10) {
      await new Promise(resolve => setTimeout(resolve, 10));
      attempts++;
    }
    
    if (!window.languageManager) {
      console.error('Language manager not available after waiting');
      return;
    }
    
    // Load stored language preference
    await window.languageManager.loadStoredLanguage();
    
    // Set current language in selector
    languageSelect.value = window.languageManager.currentLanguage;
    
    // Add event listener for language changes
    languageSelect.addEventListener('change', handleLanguageChange);
  }

  async function handleLanguageChange(event) {
    const newLanguage = event.target.value;
    
    if (!window.languageManager) {
      console.error('Language manager not available');
      return;
    }
    
    if (window.languageManager.setLanguage(newLanguage)) {
      // Preload messages for new language
      await I18n.preloadMessages();
      
      // Re-initialize internationalization with new language
      initializeI18n();
      
      // Reload role info to update any displayed messages
      if (allRoles.length > 0) {
        displayFilteredRoles();
      }
      
      // Reload page info to update any displayed messages
      if (pageInfo) {
        displayPageInfo(pageInfo);
      }
    }
  }

  // Tab switching functionality
  function initializeTabs() {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
      button.addEventListener('click', function() {
        const targetTab = this.getAttribute('data-tab');
        
        // Remove active class from all buttons and contents
        tabButtons.forEach(btn => btn.classList.remove('active'));
        tabContents.forEach(content => content.classList.remove('active'));
        
        // Add active class to clicked button and corresponding content
        this.classList.add('active');
        document.getElementById(targetTab + '-tab').classList.add('active');
      });
    });
  }

  refreshBtn.addEventListener('click', function() {
    loadRoleInfo();
  });

  roleSearch.addEventListener('input', function() {
    const searchTerm = this.value.toLowerCase().trim();
    filterRoles(searchTerm);
  });

  function filterRoles(searchTerm) {
    if (searchTerm === '') {
      filteredRoles = [...allRoles];
    } else {
      filteredRoles = allRoles.filter(role => 
        role.toLowerCase().includes(searchTerm)
      );
    }
    
    displayFilteredRoles();
    updateSearchStats();
  }

  function updateSearchStats() {
    const existingStats = document.querySelector('.search-stats');
    if (existingStats) {
      existingStats.remove();
    }

    if (roleSearch.value.trim() !== '') {
      const statsDiv = document.createElement('div');
      statsDiv.className = 'search-stats';
      statsDiv.textContent = __('searchStats', filteredRoles.length.toString(), allRoles.length.toString());
      rolesContainer.parentNode.insertBefore(statsDiv, rolesContainer);
    }
  }

  function loadRoleInfo() {
    showLoading();
    
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {type: 'GET_ROLE_INFO'}, function(response) {
          if (chrome.runtime.lastError) {
            showError(__('communicationError'));
            return;
          }
          
          if (response) {
            displayRoleInfo(response);
          } else {
            showError(__('roleInfoNotReceived'));
          }
        });
      } else {
        showError(__('activeTabNotFound'));
      }
    });
  }

  function showLoading() {
    loadingDiv.classList.remove('hidden');
    errorDiv.classList.add('hidden');
    mendixInfoDiv.classList.add('hidden');
    
    roleSearch.value = '';
    allRoles = [];
    filteredRoles = [];
  }

  function showError(message) {
    loadingDiv.classList.add('hidden');
    mendixInfoDiv.classList.add('hidden');
    errorDiv.classList.remove('hidden');
    errorMessage.textContent = message;
  }

  function displayRoleInfo(info) {
    loadingDiv.classList.add('hidden');
    errorDiv.classList.add('hidden');

    if (info.error) {
      showError(info.error);
      return;
    }

    allRoles = info.roles || [];
    filteredRoles = [...allRoles];
    displayFilteredRoles();

    // Handle page information if available
    if (info.pageInfo) {
      pageInfo = info.pageInfo;
      displayPageInfo(pageInfo);
    }

    mendixInfoDiv.classList.remove('hidden');
    
    if (allRoles.length > 0) {
      setTimeout(() => roleSearch.focus(), 100);
    }
  }

  function displayPageInfo(info) {
    pageInfoContainer.innerHTML = '';

    if (!info || (!info.page && !info.module)) {
      const noPageInfoDiv = document.createElement('div');
      noPageInfoDiv.className = 'no-page-info';
      noPageInfoDiv.textContent = __('noPageInfo');
      pageInfoContainer.appendChild(noPageInfoDiv);
      return;
    }

    if (info.page) {
      const pageItem = document.createElement('div');
      pageItem.className = 'page-info-item';
      
      const pageLabel = document.createElement('div');
      pageLabel.className = 'page-info-label';
      pageLabel.textContent = __('currentPage');
      
      const pageValue = document.createElement('div');
      pageValue.className = 'page-info-value';
      pageValue.textContent = info.page;
      
      pageItem.appendChild(pageLabel);
      pageItem.appendChild(pageValue);
      pageInfoContainer.appendChild(pageItem);
    }

    if (info.module) {
      const moduleItem = document.createElement('div');
      moduleItem.className = 'page-info-item';
      
      const moduleLabel = document.createElement('div');
      moduleLabel.className = 'page-info-label';
      moduleLabel.textContent = __('module');
      
      const moduleValue = document.createElement('div');
      moduleValue.className = 'page-info-value';
      moduleValue.textContent = info.module;
      
      moduleItem.appendChild(moduleLabel);
      moduleItem.appendChild(moduleValue);
      pageInfoContainer.appendChild(moduleItem);
    }
  }

  function displayFilteredRoles() {
    rolesContainer.innerHTML = '';

    const existingStats = document.querySelector('.search-stats');
    if (existingStats) {
      existingStats.remove();
    }

    if (!allRoles || allRoles.length === 0) {
      const noRolesDiv = document.createElement('div');
      noRolesDiv.className = 'no-roles';
      noRolesDiv.textContent = __('noRolesFound');
      rolesContainer.appendChild(noRolesDiv);
      return;
    }

    if (filteredRoles.length === 0) {
      const noResultsDiv = document.createElement('div');
      noResultsDiv.className = 'no-search-results';
      noResultsDiv.textContent = __('noSearchResults', roleSearch.value);
      rolesContainer.appendChild(noResultsDiv);
      updateSearchStats();
      return;
    }

    filteredRoles.forEach(role => {
      const roleTag = document.createElement('div');
      roleTag.className = 'role-tag';
      roleTag.textContent = role.toUpperCase();
      roleTag.title = __('role') + `: ${role}`;
      
      if (roleSearch.value.trim() !== '') {
        highlightSearchTerm(roleTag, role, roleSearch.value.trim());
      }
      
      rolesContainer.appendChild(roleTag);
    });

    updateSearchStats();
  }

  function highlightSearchTerm(element, text, searchTerm) {
    if (!searchTerm) return;
    
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    const highlightedText = text.replace(regex, '<mark style="background-color: yellow; color: black;">$1</mark>');
    element.innerHTML = highlightedText.toUpperCase();
  }

  chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if (request.type === 'ROLE_INFO') {
      displayRoleInfo(request.data);
    }
  });

  loadRoleInfo();
});
