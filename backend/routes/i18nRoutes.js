const express = require('express');
const { protect } = require('../middleware/auth');
const { cache } = require('../middleware/cache');
const i18nController = require('../controllers/i18nController');

const router = express.Router();

// Public routes
router.get('/languages', cache(3600), i18nController.getLanguages);
router.get('/:lang/namespaces', cache(3600), i18nController.getNamespaces);
router.get('/:lang/:namespace', cache(3600), i18nController.getTranslations);
router.post('/translate', i18nController.translateText);

// Protected routes
router.post('/user/language', protect, i18nController.setUserLanguage);

module.exports = router;