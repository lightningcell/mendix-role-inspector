// Mendix Role Inspector Popup Script

document.addEventListener('DOMContentLoaded', function() {
  const loadingDiv = document.getElementById('loading');
  const errorDiv = document.getElementById('error');
  const errorMessage = document.getElementById('error-message');
  const mendixInfoDiv = document.getElementById('mendix-info');
  const rolesContainer = document.getElementById('roles-container');
  const refreshBtn = document.getElementById('refresh-btn');
  const roleSearch = document.getElementById('role-search');

  let allRoles = [];
  let filteredRoles = [];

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
      statsDiv.textContent = `${filteredRoles.length} / ${allRoles.length} rol gösteriliyor`;
      rolesContainer.parentNode.insertBefore(statsDiv, rolesContainer);
    }
  }

  function loadRoleInfo() {
    showLoading();
    
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {type: 'GET_ROLE_INFO'}, function(response) {
          if (chrome.runtime.lastError) {
            showError('Sayfa ile iletişim kurulamadı. Lütfen sayfayı yenileyin.');
            return;
          }
          
          if (response) {
            displayRoleInfo(response);
          } else {
            showError('Rol bilgisi alınamadı. Lütfen sayfayı yenileyin.');
          }
        });
      } else {
        showError('Aktif tab bulunamadı.');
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

    mendixInfoDiv.classList.remove('hidden');
    
    if (allRoles.length > 0) {
      setTimeout(() => roleSearch.focus(), 100);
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
      noRolesDiv.textContent = 'Kullanıcı rolü bulunamadı';
      rolesContainer.appendChild(noRolesDiv);
      return;
    }

    if (filteredRoles.length === 0) {
      const noResultsDiv = document.createElement('div');
      noResultsDiv.className = 'no-search-results';
      noResultsDiv.textContent = `"${roleSearch.value}" ile eşleşen rol bulunamadı`;
      rolesContainer.appendChild(noResultsDiv);
      updateSearchStats();
      return;
    }

    filteredRoles.forEach(role => {
      const roleTag = document.createElement('div');
      roleTag.className = 'role-tag';
      roleTag.textContent = role.toUpperCase();
      roleTag.title = `Rol: ${role}`;
      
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
