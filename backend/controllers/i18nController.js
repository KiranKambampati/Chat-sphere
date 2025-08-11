const fs = require('fs');
const path = require('path');
const asyncHandler = require('../middleware/asyncHandler');
const { translate, getAvailableLanguages, changeLanguage } = require('../middleware/i18n');

/**
 * @desc    Get all available languages
 * @route   GET /api/v1/i18n/languages
 * @access  Public
 */
const getLanguages = asyncHandler(async (req, res) => {
  const languages = getAvailableLanguages();
  
  return res.success(languages, 'Available languages retrieved successfully');
});

/**
 * @desc    Get translation namespace for a specific language
 * @route   GET /api/v1/i18n/:lang/:namespace
 * @access  Public
 */
const getTranslations = asyncHandler(async (req, res) => {
  const { lang, namespace } = req.params;
  
  // Validate language and namespace
  const languages = getAvailableLanguages();
  const languageCodes = languages.map(lang => lang.code);
  
  if (!languageCodes.includes(lang)) {
    return res.error(`Language '${lang}' is not supported`);
  }
  
  // Check if the namespace file exists
  const filePath = path.join(process.cwd(), 'locales', lang, `${namespace}.json`);
  
  if (!fs.existsSync(filePath)) {
    return res.error(`Namespace '${namespace}' not found for language '${lang}'`);
  }
  
  try {
    const translations = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return res.success(translations);
  } catch (error) {
    return res.error('Error reading translation file');
  }
});

/**
 * @desc    Change user's preferred language
 * @route   POST /api/v1/users/preferences/language
 * @access  Private
 */
const setUserLanguage = asyncHandler(async (req, res) => {
  const { language } = req.body;
  const userId = req.user.id;
  
  // Validate language
  const languages = getAvailableLanguages();
  const languageCodes = languages.map(lang => lang.code);
  
  if (!languageCodes.includes(language)) {
    return res.error(`Language '${language}' is not supported`);
  }
  
  // Update user's language preference in the database
  const User = require('../models/User');
  await User.findByIdAndUpdate(userId, { preferredLanguage: language });
  
  // Change language for the current request
  changeLanguage(req, language);
  
  // Set language cookie
  res.cookie('i18next', language, {
    maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
    httpOnly: false, // Allow JavaScript access
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  });
  
  const message = translate(req, 'common:language.changed', { language: language });
  return res.success({ language }, message);
});

/**
 * @desc    Get available namespaces for a language
 * @route   GET /api/v1/i18n/:lang/namespaces
 * @access  Public
 */
const getNamespaces = asyncHandler(async (req, res) => {
  const { lang } = req.params;
  
  // Validate language
  const languages = getAvailableLanguages();
  const languageCodes = languages.map(lang => lang.code);
  
  if (!languageCodes.includes(lang)) {
    return res.error(`Language '${lang}' is not supported`);
  }
  
  // Get all namespace files for the language
  const langDir = path.join(process.cwd(), 'locales', lang);
  
  if (!fs.existsSync(langDir)) {
    return res.error(`Language directory for '${lang}' not found`);
  }
  
  try {
    const files = fs.readdirSync(langDir);
    const namespaces = files
      .filter(file => file.endsWith('.json'))
      .map(file => file.replace('.json', ''));
    
    return res.success(namespaces, `Namespaces for language '${lang}' retrieved successfully`);
  } catch (error) {
    return res.error('Error reading language directory');
  }
});

/**
 * @desc    Translate a text string
 * @route   POST /api/v1/i18n/translate
 * @access  Public
 */
const translateText = asyncHandler(async (req, res) => {
  const { key, options, language } = req.body;
  
  if (!key) {
    return res.error('Translation key is required');
  }
  
  // If language is provided, temporarily change the language for this request
  if (language) {
    const languages = getAvailableLanguages();
    const languageCodes = languages.map(lang => lang.code);
    
    if (!languageCodes.includes(language)) {
      return res.error(`Language '${language}' is not supported`);
    }
    
    changeLanguage(req, language);
  }
  
  const translated = translate(req, key, options || {});
  
  return res.success({ text: translated, key, language: req.language });
});

module.exports = {
  getLanguages,
  getTranslations,
  setUserLanguage,
  getNamespaces,
  translateText
};