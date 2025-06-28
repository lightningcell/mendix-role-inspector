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

  // Yenile butonu event listener
  refreshBtn.addEventListener('click', function() {
    loadRoleInfo();
  });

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

    // Rolleri göster
    displayRoles(info.roles);

    mendixInfoDiv.classList.remove('hidden');
  }

  // Rolleri göster
  function displayRoles(roles) {
    rolesContainer.innerHTML = '';

    if (!roles || roles.length === 0) {
      const noRolesDiv = document.createElement('div');
      noRolesDiv.className = 'no-roles';
      noRolesDiv.textContent = 'Kullanıcı rolü bulunamadı';
      rolesContainer.appendChild(noRolesDiv);
      return;
    }

    // Her rol için tag oluştur
    roles.forEach(role => {
      const roleTag = document.createElement('div');
      roleTag.className = 'role-tag';
      roleTag.textContent = role.toUpperCase();
      roleTag.title = `Rol: ${role}`;
      rolesContainer.appendChild(roleTag);
    });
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
