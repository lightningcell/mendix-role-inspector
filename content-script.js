// Mendix Role Inspector Content Script

// Rol bilgilerini çıkarma
function getRoleInfo() {
  const info = {
    roles: [],
    error: null
  };

  try {
    // Body element'inden rolleri çıkar
    const bodyElement = document.body;
    if (bodyElement && bodyElement.classList) {
      const classList = Array.from(bodyElement.classList);
      
      // "role-" ile başlayan class'ları filtrele
      info.roles = classList
        .filter(className => className.startsWith('role-'))
        .map(className => className.replace('role-', ''))
        .filter(role => role.length > 0);
    }

    if (info.roles.length === 0) {
      info.error = "Rol bilgisi bulunamadı";
    }

  } catch (error) {
    info.error = `Hata: ${error.message}`;
  }

  return info;
}

// Popup'a mesaj gönderme fonksiyonu
function sendRoleInfoToPopup() {
  const roleInfo = getRoleInfo();
  
  // Storage'a kaydet (popup tarafından okunacak)
  chrome.runtime.sendMessage({
    type: 'ROLE_INFO',
    data: roleInfo
  });
}

// Sayfa yüklendiğinde ve popup açıldığında bilgi gönder
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'GET_ROLE_INFO') {
    const roleInfo = getRoleInfo();
    sendResponse(roleInfo);
  }
});

// Sayfa değişikliklerini dinle (SPA uygulamaları için)
let lastRoles = [];
function checkForRoleChanges() {
  const currentInfo = getRoleInfo();
  const currentRoles = JSON.stringify(currentInfo.roles);
  
  if (currentRoles !== JSON.stringify(lastRoles)) {
    lastRoles = currentInfo.roles;
    sendRoleInfoToPopup();
  }
}

// Periyodik kontrol (her 2 saniyede bir)
setInterval(checkForRoleChanges, 2000);

// İlk yükleme
setTimeout(() => {
  sendRoleInfoToPopup();
}, 1000);
