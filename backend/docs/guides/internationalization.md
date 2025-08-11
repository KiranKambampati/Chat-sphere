# Internationalization (i18n) Guide

## Overview

Internationalization (i18n) is the process of designing and developing an application that can be adapted to different languages and regions. ChatSphere uses the `i18next` library along with related middleware to provide comprehensive internationalization support.

## Features

- Multi-language support with automatic language detection
- Namespace-based translation organization
- Dynamic language switching
- Interpolation for dynamic content
- Pluralization support
- Fallback language handling

## Supported Languages

ChatSphere currently supports the following languages:

- English (en) - Default
- Spanish (es)
- French (fr)
- German (de)
- Japanese (ja)
- Chinese (zh)

## Directory Structure

Translation files are organized in the `locales` directory with the following structure:

```
locales/
├── en/
│   ├── common.json
│   ├── auth.json
│   ├── chat.json
│   ├── user.json
│   └── error.json
├── es/
│   ├── common.json
│   ├── auth.json
│   └── ...
└── ...
```

## Translation Namespaces

Translations are organized into the following namespaces:

- **common**: General phrases used throughout the application
- **auth**: Authentication and authorization related messages
- **chat**: Chat and messaging related text
- **user**: User profile and settings related text
- **error**: Error messages

## Usage in Code

### Backend (Node.js)

#### Basic Translation

```javascript
const { translate } = require('../middleware/i18n');

// In a controller or route handler
const welcomeMessage = translate(req, 'common:welcome');
res.success({ message: welcomeMessage });
```

#### Translation with Variables

```javascript
const username = 'John';
const welcomeMessage = translate(req, 'common:welcomeUser', { username });
// If the translation is "Welcome, {{username}}!", this will return "Welcome, John!"
```

#### Pluralization

```javascript
const messageCount = 5;
const notification = translate(req, 'chat:newMessages', { count: messageCount });
// This might return "You have 5 new messages" based on the translation rules
```

### Frontend (React)

#### Setting Up i18next in React

```javascript
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import Backend from 'i18next-http-backend';
import LanguageDetector from 'i18next-browser-languagedetector';

i18n
  .use(Backend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    debug: process.env.NODE_ENV === 'development',
    interpolation: {
      escapeValue: false,
    },
    backend: {
      loadPath: '/api/v1/i18n/{{lng}}/{{ns}}',
    },
  });

export default i18n;
```

#### Using Translations in Components

```javascript
import { useTranslation } from 'react-i18next';

function WelcomeComponent() {
  const { t } = useTranslation('common');
  
  return (
    <div>
      <h1>{t('welcome')}</h1>
      <p>{t('welcomeDescription')}</p>
    </div>
  );
}
```

#### Translation with Variables

```javascript
import { useTranslation } from 'react-i18next';

function UserGreeting({ username }) {
  const { t } = useTranslation('common');
  
  return (
    <div>
      <h2>{t('welcomeUser', { username })}</h2>
    </div>
  );
}
```

#### Language Switching

```javascript
import { useTranslation } from 'react-i18next';

function LanguageSwitcher() {
  const { i18n } = useTranslation();
  
  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
  };
  
  return (
    <div>
      <button onClick={() => changeLanguage('en')}>English</button>
      <button onClick={() => changeLanguage('es')}>Español</button>
      <button onClick={() => changeLanguage('fr')}>Français</button>
      <button onClick={() => changeLanguage('de')}>Deutsch</button>
      <button onClick={() => changeLanguage('ja')}>日本語</button>
      <button onClick={() => changeLanguage('zh')}>中文</button>
    </div>
  );
}
```

## Translation File Format

Translation files are JSON files with key-value pairs. Here's an example of a `common.json` file in English:

```json
{
  "welcome": "Welcome to ChatSphere",
  "welcomeUser": "Welcome, {{username}}!",
  "loading": "Loading...",
  "error": "An error occurred",
  "save": "Save",
  "cancel": "Cancel",
  "delete": "Delete",
  "edit": "Edit",
  "newMessages": "You have {{count}} new message",
  "newMessages_plural": "You have {{count}} new messages",
  "language": "Language",
  "theme": "Theme",
  "settings": "Settings"
}
```

## Adding a New Language

1. Create a new directory in the `locales` folder with the language code (e.g., `locales/it/` for Italian)
2. Copy the JSON files from the `en` directory to the new language directory
3. Translate the values in the JSON files
4. Add the new language code to the `SUPPORTED_LANGUAGES` environment variable

## Adding New Translation Keys

1. Add the new key to the appropriate namespace file in the default language (English)
2. Add the same key to all other language files with appropriate translations
3. If a translation is not available for a specific language, the system will fall back to English

## API Endpoints for i18n

ChatSphere provides API endpoints for managing translations:

### Get Available Languages

```
GET /api/v1/i18n/languages
```

Returns a list of available languages with their codes and names.

### Get Translation Namespace

```
GET /api/v1/i18n/:lang/:namespace
```

Returns the translation JSON for the specified language and namespace.

### Change User Language Preference

```
POST /api/v1/users/preferences/language
```

Body:
```json
{
  "language": "fr"
}
```

Sets the user's preferred language and returns a success message.

## Best Practices

### 1. Use Namespaces Effectively

Organize translations into logical namespaces to keep files manageable and make it easier to find specific translations.

### 2. Use Translation Keys, Not English Text

Use semantic keys rather than English sentences as translation keys:

```javascript
// Good
t('common:welcome')

// Avoid
t('common:Welcome to ChatSphere')
```

### 3. Provide Context for Translators

Add comments in translation files to provide context for translators:

```json
{
  "welcome": "Welcome to ChatSphere", // Shown on the landing page
  "open": "Open" // Button text for opening a chat
}
```

### 4. Handle Pluralization

Use pluralization features for messages that change based on count:

```json
{
  "messageCount": "{{count}} message",
  "messageCount_plural": "{{count}} messages"
}
```

### 5. Test with Right-to-Left (RTL) Languages

If you plan to support RTL languages like Arabic or Hebrew, test your UI with these languages to ensure proper layout.

## Troubleshooting

### Missing Translations

If a translation is missing, the system will fall back to the default language (English). Check the server logs for warnings about missing translations.

### Language Detection Issues

Language detection uses the following sources in order:
1. Query parameter (`?lng=fr`)
2. Cookie (`i18next`)
3. Accept-Language header

If the detected language is not what you expect, check these sources.

### Performance Considerations

- Use namespaces to load only the translations needed for specific parts of the application
- Consider bundling translations with the frontend application for faster initial loading
- Use caching headers for translation API endpoints

## Conclusion

Internationalization is a key feature for making ChatSphere accessible to users around the world. By following this guide, you can effectively use, extend, and maintain the i18n capabilities of the application.