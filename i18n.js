// Internationalization helper functions

class I18n {
  static messageCache = new Map();
  
  static async loadMessages(lang) {
    if (this.messageCache.has(lang)) {
      return this.messageCache.get(lang);
    }
    
    try {
      const response = await fetch(chrome.runtime.getURL(`_locales/${lang}/messages.json`));
      const messages = await response.json();
      this.messageCache.set(lang, messages);
      return messages;
    } catch (error) {
      console.log(`Could not load messages for language: ${lang}`, error);
      return null;
    }
  }

  static async preloadMessages() {
    const userLang = window.languageManager ? window.languageManager.currentLanguage : null;
    const browserLang = chrome.i18n.getUILanguage().substring(0, 2);
    
    // Preload user's selected language if different from browser
    if (userLang && userLang !== browserLang) {
      await this.loadMessages(userLang);
    }
  }

  static getMessage(key, substitutions = null) {
    // Get user's selected language
    const userLang = window.languageManager ? window.languageManager.currentLanguage : null;
    const browserLang = chrome.i18n.getUILanguage().substring(0, 2);
    
    // If user selected a different language than browser default, use cached messages
    if (userLang && userLang !== browserLang) {
      const messages = this.messageCache.get(userLang);
      if (messages && messages[key]) {
        let message = messages[key].message;
        
        if (substitutions) {
          if (Array.isArray(substitutions)) {
            substitutions.forEach((sub, index) => {
              message = message.replace(`$${index + 1}`, sub);
            });
          } else {
            message = message.replace('$1', substitutions);
          }
        }
        
        return message;
      }
    }
    
    // Use Chrome's native i18n API (for browser language or fallback)
    if (typeof chrome !== 'undefined' && chrome.i18n) {
      return chrome.i18n.getMessage(key, substitutions) || key;
    }
    
    return key; // fallback
  }

  static formatMessage(key, ...substitutions) {
    return this.getMessage(key, substitutions);
  }

  static getCurrentLanguage() {
    if (window.languageManager) {
      return window.languageManager.currentLanguage;
    }
    if (typeof chrome !== 'undefined' && chrome.i18n) {
      return chrome.i18n.getUILanguage().substring(0, 2);
    }
    return 'en'; // fallback
  }

  static isRTL() {
    const rtlLanguages = ['ar', 'he', 'fa', 'ur'];
    const currentLang = this.getCurrentLanguage();
    return rtlLanguages.includes(currentLang);
  }
}

// Global shortcut function
function __(key, ...substitutions) {
  return I18n.getMessage(key, substitutions);
}

// Export for modules if needed
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { I18n, __ };
}
