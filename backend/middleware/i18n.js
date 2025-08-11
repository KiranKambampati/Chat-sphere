/**
 * Internationalization (i18n) middleware
 * Provides multi-language support for the application
 */
const i18next = require('i18next');
const i18nextMiddleware = require('i18next-http-middleware');
const Backend = require('i18next-fs-backend');
const path = require('path');
const fs = require('fs');

/**
 * Configure internationalization
 * @param {Object} app - Express app instance
 * @returns {Object} Express app instance with i18n configured
 */
const configureI18n = (app) => {
  // Create locales directory if it doesn't exist
  const localesDir = path.join(__dirname, '../locales');
  if (!fs.existsSync(localesDir)) {
    fs.mkdirSync(localesDir, { recursive: true });
    
    // Create default language files if they don't exist
    createDefaultLanguageFiles(localesDir);
  }
  
  // Initialize i18next
  i18next
    .use(Backend)
    .use(i18nextMiddleware.LanguageDetector)
    .init({
      backend: {
        loadPath: path.join(localesDir, '{{lng}}/{{ns}}.json'),
        addPath: path.join(localesDir, '{{lng}}/{{ns}}.missing.json'),
      },
      fallbackLng: 'en',
      preload: ['en', 'es', 'fr', 'de', 'ja', 'zh'],
      saveMissing: process.env.NODE_ENV !== 'production',
      debug: process.env.NODE_ENV === 'development',
      detection: {
        order: ['querystring', 'cookie', 'header'],
        lookupQuerystring: 'lang',
        lookupCookie: 'i18next',
        lookupHeader: 'accept-language',
        caches: ['cookie'],
      },
      ns: ['common', 'auth', 'chat', 'user', 'error'],
      defaultNS: 'common',
    });
  
  // Use i18next middleware
  app.use(i18nextMiddleware.handle(i18next));
  
  return app;
};

/**
 * Create default language files
 * @param {String} localesDir - Path to locales directory
 */
const createDefaultLanguageFiles = (localesDir) => {
  const languages = ['en', 'es', 'fr', 'de', 'ja', 'zh'];
  const namespaces = ['common', 'auth', 'chat', 'user', 'error'];
  
  // Default translations
  const defaultTranslations = {
    common: {
      en: {
        welcome: 'Welcome to ChatSphere',
        loading: 'Loading...',
        save: 'Save',
        cancel: 'Cancel',
        delete: 'Delete',
        edit: 'Edit',
        search: 'Search',
        settings: 'Settings',
        notifications: 'Notifications',
        profile: 'Profile',
        logout: 'Logout',
        language: 'Language',
        theme: 'Theme',
        dark: 'Dark',
        light: 'Light',
        system: 'System',
      },
    },
    auth: {
      en: {
        login: 'Login',
        register: 'Register',
        email: 'Email',
        password: 'Password',
        confirmPassword: 'Confirm Password',
        forgotPassword: 'Forgot Password',
        resetPassword: 'Reset Password',
        username: 'Username',
        loginSuccess: 'Logged in successfully',
        registerSuccess: 'Registered successfully',
        logoutSuccess: 'Logged out successfully',
        passwordResetSuccess: 'Password reset successfully',
      },
    },
    chat: {
      en: {
        newMessage: 'New Message',
        newChat: 'New Chat',
        addParticipants: 'Add Participants',
        leaveChat: 'Leave Chat',
        deleteChat: 'Delete Chat',
        typing: 'is typing...',
        online: 'Online',
        offline: 'Offline',
        lastSeen: 'Last seen',
        messageDeleted: 'This message was deleted',
        sendMessage: 'Send Message',
        attachment: 'Attachment',
        voice: 'Voice',
        video: 'Video',
        call: 'Call',
      },
    },
    user: {
      en: {
        friends: 'Friends',
        addFriend: 'Add Friend',
        removeFriend: 'Remove Friend',
        block: 'Block',
        unblock: 'Unblock',
        status: 'Status',
        activity: 'Activity',
        bio: 'Bio',
        phone: 'Phone',
        location: 'Location',
        joinedOn: 'Joined on',
        lastActive: 'Last active',
      },
    },
    error: {
      en: {
        notFound: 'Not Found',
        unauthorized: 'Unauthorized',
        forbidden: 'Forbidden',
        serverError: 'Server Error',
        badRequest: 'Bad Request',
        invalidCredentials: 'Invalid credentials',
        userNotFound: 'User not found',
        emailInUse: 'Email already in use',
        usernameInUse: 'Username already in use',
        passwordMismatch: 'Passwords do not match',
        weakPassword: 'Password is too weak',
        invalidToken: 'Invalid or expired token',
        networkError: 'Network error',
        unknownError: 'An unknown error occurred',
      },
    },
  };
  
  // Create language directories and files
  languages.forEach(lang => {
    const langDir = path.join(localesDir, lang);
    if (!fs.existsSync(langDir)) {
      fs.mkdirSync(langDir, { recursive: true });
    }
    
    namespaces.forEach(ns => {
      const filePath = path.join(langDir, `${ns}.json`);
      if (!fs.existsSync(filePath)) {
        // Use English as default for all languages initially
        const content = defaultTranslations[ns]?.en || {};
        fs.writeFileSync(filePath, JSON.stringify(content, null, 2));
      }
    });
  });
};

/**
 * Translate text using i18next
 * @param {String} key - Translation key
 * @param {Object} options - Translation options
 * @param {String} lng - Language code
 * @returns {String} Translated text
 */
const translate = (key, options = {}, lng = null) => {
  return i18next.t(key, { ...options, lng });
};

/**
 * Get available languages
 * @returns {Array} Array of available languages
 */
const getAvailableLanguages = () => {
  return i18next.languages || ['en'];
};

/**
 * Change language for current request
 * @param {Object} req - Express request object
 * @param {String} lng - Language code
 */
const changeLanguage = (req, lng) => {
  if (req && req.i18n) {
    req.i18n.changeLanguage(lng);
  }
};

module.exports = {
  configureI18n,
  translate,
  getAvailableLanguages,
  changeLanguage,
};