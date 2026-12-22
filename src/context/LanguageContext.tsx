import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'en' | 'hi';

export interface TranslationDict {
  [key: string]: {
    en: string;
    hi: string;
  };
}

export const translations: TranslationDict = {
  // Navigation Links
  'nav.home': { en: 'Home', hi: 'मुख्य पृष्ठ' },
  'nav.menu': { en: 'Our Menu', hi: 'हमारा मेनू' },
  'nav.office': { en: 'Office Box Service', hi: 'ऑफिस बॉक्स सेवा' },
  'nav.reserve': { en: 'Reserve a Table', hi: 'टेबल आरक्षण' },
  'nav.about': { en: 'About', hi: 'हमारे बारे में' },
  'nav.gallery': { en: 'Gallery', hi: 'गैलरी' },
  'nav.journal': { en: 'Sattvic Journal', hi: 'सात्विक पत्रिका' },
  'nav.contact': { en: 'Contact', hi: 'संपर्क करें' },

  // General CTA / Buttons
  'btn.order': { en: 'Order via WhatsApp', hi: 'व्हाट्सएप द्वारा ऑर्डर करें' },
  'btn.details': { en: 'View Details', hi: 'विवरण देखें' },
  'btn.cart': { en: 'Add to Cart', hi: 'कार्ट में जोड़ें' },
  'btn.close': { en: 'Close', hi: 'बंद करें' },
  'btn.restore': { en: 'Restore', hi: 'पुनर्स्थापित करें' },
  'btn.commit': { en: 'Commit', hi: 'दर्ज करें' },

  // Menu Filters & Section
  'menu.title': { en: 'Our Sattvic Menu', hi: 'हमारा सात्विक मेनू' },
  'menu.slogan': { en: '"Sourced from local organic farms, seasoned with whole natural spices, cooked with devotion and pure intention."', hi: '"स्थानीय जैविक खेतों से प्राप्त, शुद्ध प्राकृतिक मसालों से सुसज्जित, भक्ति और पवित्र भाव से पकाया गया।"' },
  'menu.filter.all': { en: 'All Dishes', hi: 'सभी व्यंजन' },
  'menu.filter.breakfast': { en: 'Breakfast', hi: 'नाश्ता' },
  'menu.filter.main': { en: 'Main Course', hi: 'मुख्य भोजन' },
  'menu.filter.snacks': { en: 'Snacks & Starters', hi: 'अल्पाहार और शुरुआत' },
  'menu.filter.sweets': { en: 'Traditional Sweets', hi: 'पारंपरिक मिठाइयाँ' },
  'menu.filter.beverages': { en: 'Beverages', hi: 'पेय पदार्थ' },
  'menu.filter.nog': { en: 'No Onion-Garlic Only', hi: 'बिना प्याज-लहसुन' },
  'menu.filter.vegan': { en: 'Vegan Only', hi: 'केवल वीगन' },
  'menu.disclaimer.title': { en: 'Divine Integrity Notice:', hi: 'पवित्र सत्यता सूचना:' },
  'menu.disclaimer.text': { en: 'All items are 100% vegetarian. Prepared in a pure, consecrated sattvic kitchen. Absolutely no eggs, gelatine, lard, or animal products. We maintain rigorous standards with zero shared equipment for non-sattvic foods.', hi: 'सभी व्यंजन 100% शाकाहारी हैं। एक शुद्ध, पवित्र सात्विक रसोई में तैयार। बिल्कुल कोई अंडा, जिलेटिन, चर्बी या पशु उत्पाद नहीं। हम गैर-सात्विक खाद्य पदार्थों के लिए शून्य साझा उपकरणों के साथ कठोर मानकों को बनाए रखते हैं।' },
  'menu.catering.title': { en: 'Need customized catering or a bulk thali supply?', hi: 'अनुकूलित खान-पान या थोक थाली आपूर्ति की आवश्यकता है?' },
  'menu.catering.text': { en: 'We curate bespoke family packages, wedding menus, and devotional thali supplies directly delivered. Get in touch with our kitchen team via WhatsApp.', hi: 'हम सीधे वितरित किए जाने वाले परिवार पैकेज, शादी के मेनू और भक्तिमय थाली की आपूर्ति की व्यवस्था करते हैं। व्हाट्सएप के माध्यम से हमारी रसोई टीम से संपर्क करें।' },

  // Scribe / Journal
  'journal.title': { en: 'Sattvic Chronicles & Editor', hi: 'सात्विक गाथा और संपादक' },
  'journal.subtitle': { en: 'A dynamic, version-controlled repository to compose and curate scriptures, ancient recipe notes, and cooking guidelines.', hi: 'शास्त्रों, प्राचीन नुस्खा नोट्स और खाना पकाने के दिशा-निर्देशों की रचना और संपादन के लिए एक गतिशील संस्करण-नियंत्रित भंडार।' },
  'journal.choose': { en: 'CHOOSE CHRONICLE', hi: 'गाथा चुनें' },
  'journal.commits': { en: 'COMMIT JOURNAL', hi: 'दर्ज इतिहास' },
  'journal.editor': { en: 'The Scribe Editor', hi: 'लेखक संपादक' },
  'journal.preview': { en: 'Divine Live Preview', hi: 'पवित्र जीवंत पूर्वावलोकन' },
  'journal.uncommitted': { en: 'Uncommitted Draft Changes Detected', hi: 'बिना सहेजे हुए मसौदा परिवर्तन मिले' },

  // Nutritional/Benefits collapsible on Menu item
  'nutrition.title': { en: 'View Nutritional Information & Sattvic Benefits', hi: 'पोषण संबंधी जानकारी और सात्विक लाभ देखें' },
  'nutrition.hide': { en: 'Hide Nutritional Information', hi: 'पोषण संबंधी जानकारी छिपाएं' },
  'nutrition.calories': { en: 'Energy', hi: 'ऊर्जा' },
  'nutrition.protein': { en: 'Protein', hi: 'प्रोटीन' },
  'nutrition.carbs': { en: 'Carbs', hi: 'कार्बोहाइड्रेट' },
  'nutrition.fat': { en: 'Healthy Fat', hi: 'स्वस्थ वसा' },
  'nutrition.prana': { en: 'Prana Level', hi: 'प्राण स्तर' },
  'nutrition.dosha': { en: 'Ayurvedic Impact', hi: 'आयुर्वेदिक प्रभाव' },
  'nutrition.benefits': { en: 'Sattvic Health Benefits', hi: 'सात्विक स्वास्थ्य लाभ' },

  // Dish Card Tags
  'tag.nog': { en: 'No Onion-Garlic', hi: 'बिना प्याज-लहसुन' },
  'tag.vegan': { en: 'Vegan', hi: 'वीगन' }
};

interface LanguageContextProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('sattvic_language');
    return (saved === 'en' || saved === 'hi') ? saved : 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('sattvic_language', lang);
  };

  const t = (key: string): string => {
    const trans = translations[key];
    if (!trans) return key;
    return trans[language] || trans['en'] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
