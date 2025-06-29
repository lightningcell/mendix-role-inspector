// Mendix Role Inspector Popup Script

document.addEventListener('DOMContentLoaded', function() {
  // DOM elementleri
  const loadingDiv = document.getElementById('loading');
  const errorDiv = document.getElementById('error');
  const errorMessage = document.getElementById('error-message');
  const mendixInfoDiv = document.getElementById('mendix-info');
  const mxVersionSpan = document.getElementById('mx-version');
  const rolesContainer = document.getElementById('roles-container');
  const refreshBtn = document.getElementById('refresh-btn');
  const roleSearch = document.getElementById('role-search');

  // Tüm roller ve arama durumu
  let allRoles = [];
  let filteredRoles = [];

  // Yenile butonu event listener
  refreshBtn.addEventListener('click', function() {
    loadRoleInfo();
  });

  // Arama event listener'ı ekle
  roleSearch.addEventListener('input', function() {
    const searchTerm = this.value.toLowerCase().trim();
    filterRoles(searchTerm);
  });

  // Klavye kısayolları
  roleSearch.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      // ESC tuşu ile arama kutusunu temizle
      this.value = '';
      filterRoles('');
      this.blur();
    } else if (e.key === 'Enter') {
      // Enter tuşu ile arama kutusunu kapat
      this.blur();
    }
  });

  // Ctrl+F ile arama kutusuna odaklan
  document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
      e.preventDefault();
      roleSearch.focus();
      roleSearch.select();
    }
  });

  // Arama fonksiyonu
  function filterRoles(searchTerm) {
    if (searchTerm === '') {
      // Arama terimi boşsa tüm rolleri göster
      filteredRoles = [...allRoles];
    } else {
      // Arama terimine göre filtrele
      filteredRoles = allRoles.filter(role => 
        role.toLowerCase().includes(searchTerm)
      );
    }
    
    displayFilteredRoles();
    updateSearchStats();
  }

  // Arama istatistiklerini güncelle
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

  // Rol bilgilerini yükle
  function loadRoleInfo() {
    showLoading();
    
    // Aktif tab'dan rol bilgilerini al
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

  // Loading göster
  function showLoading() {
    loadingDiv.classList.remove('hidden');
    errorDiv.classList.add('hidden');
    mendixInfoDiv.classList.add('hidden');
    
    // Arama kutusunu temizle
    roleSearch.value = '';
    allRoles = [];
    filteredRoles = [];
  }

  // Hata göster
  function showError(message) {
    loadingDiv.classList.add('hidden');
    mendixInfoDiv.classList.add('hidden');
    errorDiv.classList.remove('hidden');
    errorMessage.textContent = message;
  }

  // Rol bilgilerini göster
  function displayRoleInfo(info) {
    loadingDiv.classList.add('hidden');
    errorDiv.classList.add('hidden');

    if (info.error) {
      showError(info.error);
      return;
    }

    // Rolleri kaydet ve göster
    allRoles = info.roles || [];
    filteredRoles = [...allRoles];
    displayFilteredRoles();

    mendixInfoDiv.classList.remove('hidden');
    
    // Arama kutusuna odaklan
    if (allRoles.length > 0) {
      setTimeout(() => roleSearch.focus(), 100);
    }
  }

  // Filtrelenmiş rolleri göster
  function displayFilteredRoles() {
    rolesContainer.innerHTML = '';

    // Arama istatistiklerini temizle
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

    // Arama sonucu boşsa
    if (filteredRoles.length === 0) {
      const noResultsDiv = document.createElement('div');
      noResultsDiv.className = 'no-search-results';
      noResultsDiv.textContent = `"${roleSearch.value}" ile eşleşen rol bulunamadı`;
      rolesContainer.appendChild(noResultsDiv);
      updateSearchStats();
      return;
    }

    // Filtrelenmiş rolleri göster
    filteredRoles.forEach(role => {
      const roleTag = document.createElement('div');
      roleTag.className = 'role-tag';
      roleTag.textContent = role.toUpperCase();
      roleTag.title = `Rol: ${role}`;
      
      // Arama terimini vurgula
      if (roleSearch.value.trim() !== '') {
        highlightSearchTerm(roleTag, role, roleSearch.value.trim());
      }
      
      rolesContainer.appendChild(roleTag);
    });

    updateSearchStats();
  }

  // Arama terimini vurgula
  function highlightSearchTerm(element, text, searchTerm) {
    if (!searchTerm) return;
    
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    const highlightedText = text.replace(regex, '<mark style="background-color: yellow; color: black;">$1</mark>');
    element.innerHTML = highlightedText.toUpperCase();
  }

  // Background script'ten gelen mesajları dinle
  chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if (request.type === 'ROLE_INFO') {
      displayRoleInfo(request.data);
    }
  });

  // Sayfa yüklendiğinde rol bilgilerini al
  loadRoleInfo();
});

// Popup kapatıldığında temizlik
window.addEventListener('beforeunload', function() {
  // Gerekirse temizlik işlemleri
});
