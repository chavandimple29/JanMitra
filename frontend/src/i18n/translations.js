export const LANGUAGES = [
  {
    code: "en",
    name: "English",
    nativeName: "English",
    speechLocale: "en-IN",
    samplePrompt:
      "Example: Overflowing garbage bin near Gandhi Nagar Market for 3 days.",
  },
  {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    speechLocale: "hi-IN",
    samplePrompt:
      "उदाहरण: गांधी नगर मार्केट के पास तीन दिन से कचरा नहीं उठाया गया है।",
  },
  {
    code: "gu",
    name: "Gujarati",
    nativeName: "ગુજરાતી",
    speechLocale: "gu-IN",
    samplePrompt:
      "ઉદાહરણ: નવરંગપુરા શાળા પાસે ગટર ઉભરાઈ રહી છે અને પાણી ભરાયું છે.",
  },
];

export const CATEGORIES = [
  "Garbage Collection",
  "Public Sanitation",
  "Drainage",
  "Waterlogging",
  "Street Cleaning",
  "Other Civic Issues",
];

export const PRIORITIES = ["Low", "Medium", "High", "Critical"];

export const STATUSES = [
  "Complaint Submitted",
  "Under Review",
  "Assigned to Department",
  "Work in Progress",
  "Resolved",
  "Closed",
  "Rejected",
];

export const DEPARTMENTS = [
  "Sanitation & Waste Management",
  "Drainage & Storm Water",
  "Public Health & Hygiene",
  "Road & Street Maintenance",
  "General Civic Maintenance",
];

export const TRANSLATIONS = {
  en: {
    brandName: "JanMitra",
    tagline: "Speak. Report. Resolve.",
    navHome: "Home",
    navReport: "Report Issue",
    navTrack: "Track Complaint",
    navHotspots: "Hotspots",
    navDashboard: "Citizen Portal",
    navAdmin: "Admin Console",
    heroTitle: "Report Civic Problems Simply by Speaking",
    heroSubtitle:
      "No complicated forms. Speak in Hindi, Gujarati, or English — JanMitra transcribes, categorizes, checks duplicates, and gives you an instant tracking ID.",
    tapToSpeak: "Tap Microphone to Speak",
    reportBtn: "Report a Problem",
    trackBtn: "Track Complaint",
    howItWorksTitle: "How to Report in 3 Simple Steps",
    step1Title: "1. Choose Language & Tap Mic",
    step1Desc: "Pick English, Hindi, or Gujarati and press the large microphone button.",
    step2Title: "2. Speak & Review AI Analysis",
    step2Desc: "Check the transcript, detected category, urgency, and any duplicate reports.",
    step3Title: "3. Confirm Area & Get ID",
    step3Desc: "Verify your street or ward and receive a multilingual acknowledgement & tracking ID.",
    recentTitle: "Recently Submitted Civic Reports",
    recentSubtitle: "Live anonymized reports registered in JanMitra.",
    viewAllBtn: "Citizen Portal",
    reportPageTitle: "Voice-First Smart Complaint",
    reportPageSubtitle:
      "Tap the microphone and speak clearly, or type your issue below. JanMitra extracts details, checks urgency, and detects potential duplicates.",
    selectLanguageLabel: "1. Select Your Language",
    micPromptIdle: "Tap microphone to start recording",
    micPromptListening: "Listening... Speak clearly now. Tap again to stop.",
    retryBtn: "Retry Recording",
    clearBtn: "Clear",
    analyzeBtn: "Analyze & Check Duplicates",
    analyzingBtn: "Analyzing Complaint...",
    transcriptLabel: "2. Review or Edit Your Complaint",
    transcriptPlaceholder: "Your spoken complaint will appear here, or type manually...",
    locationLabel: "3. Area / Ward / Landmark",
    locationPlaceholder: "e.g., Ward 12, Gandhi Nagar Market, Near Civil Hospital",
    submitBtn: "Submit Complaint",
    submittingBtn: "Analyzing & Submitting...",
    manualFallbackTitle: "Voice recognition unavailable — Manual typing active",
    manualFallbackDesc:
      "Your browser does not support built-in speech recognition or microphone access is blocked. Please type your complaint directly below.",
    successHeading: "Thank You! Your Complaint Is Registered",
    successSubheading:
      "Your civic report has been logged. Save or print your acknowledgement below to track every step.",
    ackTitle: "Official Citizen Acknowledgement",
    ackIdLabel: "Unique Complaint ID",
    ackCategoryLabel: "Category",
    ackSubmittedAtLabel: "Submitted On",
    ackPriorityLabel: "Assigned Priority",
    ackDepartmentLabel: "Routed Department",
    ackNextStepLabel: "Expected Next Step",
    ackNextStepDesc:
      "Your complaint is now in queue for municipal review and department assignment. You can follow every status update live using your Complaint ID.",
    ackPrintBtn: "Print Acknowledgement",
    ackDownloadBtn: "Download Receipt",
    trackThisBtn: "Track Live Journey",
    reportAnotherBtn: "Submit Another Report",
    trackPageTitle: "Track Your Complaint Journey",
    trackPageSubtitle:
      "Enter your JanMitra Complaint ID (for example, JM-2026-0001) to view the 6-stage progress timeline.",
    trackPlaceholder: "Enter Complaint ID (e.g. JM-2026-0001)",
    searchBtn: "Track Status",
    voiceBrowserHint:
      "Voice works best in Chrome or Edge with internet and microphone access.",
    replayVoiceBtn: "Replay Voice",
    muteVoiceBtn: "Mute Voice",
    unmuteVoiceBtn: "Unmute Voice",
    voiceConfirmPrefix: "Your complaint has been registered. Your complaint ID is",
    trackSpeakIdTitle: "Speak Complaint ID",
    trackListeningId: "Listening for your Complaint ID... Speak like 'J M 2026 0001'.",
    trackIdParseFailed:
      "Could not recognize a valid Complaint ID (e.g. JM-2026-0001). Please try speaking again or type it manually.",
    trackNotFoundSpeech: "No complaint was found with that ID. Please check and try again.",
    trackStatusSpeechPrefix: "Complaint",
    trackStatusSpeechCurrent: "Current status is",
    trackStatusSpeechNote: "Latest update:",
    citizenEmptyTitle: "No complaints yet. Report your first issue!",
    citizenEmptyDesc:
      "Complaints submitted from this browser will appear here for quick tracking.",
    citizenBrowserLocalNotice:
      "Showing complaints submitted from this browser only (stored locally, not tied to a user account).",
    speechErrors: {
      unsupported:
        "Speech recognition is not supported by this browser (try Chrome or Edge). Please type manually.",
      "not-allowed":
        "Microphone permission was denied. Please allow mic access in browser settings or type manually.",
      "service-not-allowed":
        "Speech recognition service is blocked in this browser. Please type manually.",
      "audio-capture":
        "No working microphone was detected. Please connect a microphone or type manually.",
      "no-speech":
        "No speech detected. Tap the microphone and speak clearly close to your mic.",
      network:
        "Voice recognition requires an active internet connection in this browser. You can still type manually.",
      timeout:
        "Listening timed out. Tap the microphone to retry or type manually.",
      aborted: "",
      unknown:
        "Voice capture stopped due to a speech service error. You can retry or type manually.",
    },
    generateAppBtn: "Generate Application",
    regenerateAppBtn: "Regenerate Application",
    generatingAppStatus: "Preparing your application...",
    appPreviewTitle: "Generated Formal Application",
    appEditHint: "Review or edit the letter below before submitting.",
    appAreaChangedHint:
      "Area or name changed. Click Regenerate to update the letter, or keep your edits.",
    applicantNameLabel: "Your Name (Optional)",
    applicantNamePlaceholder: "e.g., Rameshbhai Patel (leave blank to sign as Citizen)",
    aiModeGemini: "Gemini AI",
    aiModeFallback: "Smart fallback",
    copyAppBtn: "Copy application",
    copiedAppBtn: "Copied",
    printPdfBtn: "Print / Save as PDF",
    voiceAppReady: "Your application is ready. Please review and submit.",
    generateFallbackNotice:
      "Could not generate formatted letter right now — you can still submit your complaint directly.",
    footerNote:
      "JanMitra Prototype (Team JanVox) — AI-assisted multilingual civic reporting demonstration. Not connected to live municipal authority systems.",
  },
  hi: {
    brandName: "जनमित्र (JanMitra)",
    tagline: "बोलें। दर्ज करें। समाधान पाएं।",
    navHome: "होम",
    navReport: "शिकायत दर्ज करें",
    navTrack: "शिकायत ट्रैक करें",
    navHotspots: "हॉटस्पॉट्स",
    navDashboard: "नागरिक पोर्टल",
    navAdmin: "एडमिन कंसोल",
    heroTitle: "बोलकर आसानी से नागरिक समस्या दर्ज करें",
    heroSubtitle:
      "लंबे फॉर्म भरने की ज़रूरत नहीं। हिन्दी, गुजराती या अंग्रेज़ी में बोलें — जनमित्र आपकी बात लिखकर, श्रेणी और प्राथमिकता तय कर तुरंत ट्रैकिंग आईडी देगा।",
    tapToSpeak: "बोलने के लिए माइक दबाएं",
    reportBtn: "समस्या दर्ज करें",
    trackBtn: "शिकायत ट्रैक करें",
    howItWorksTitle: "3 आसान चरणों में शिकायत दर्ज करें",
    step1Title: "1. भाषा चुनें और माइक दबाएं",
    step1Desc: "हिन्दी, गुजराती या अंग्रेज़ी चुनें और बड़ा माइक बटन दबाएं।",
    step2Title: "2. समस्या बोलें और विश्लेषण जांचें",
    step2Desc: "लिखा हुआ पाठ, श्रेणी, तात्कालिकता और संभावित डुप्लिकेट शिकायत जांचें।",
    step3Title: "3. क्षेत्र लिखें और आईडी पाएं",
    step3Desc: "अपना मोहल्ला/वार्ड लिखें और तुरंत बहुभाषी रसीद व ट्रैकिंग आईडी प्राप्त करें।",
    recentTitle: "हाल ही में दर्ज नागरिक शिकायतें",
    recentSubtitle: "जनमित्र में दर्ज हाल की सार्वजनिक शिकायतें।",
    viewAllBtn: "नागरिक पोर्टल देखें",
    reportPageTitle: "आवाज़ से स्मार्ट शिकायत दर्ज करें",
    reportPageSubtitle:
      "माइक बटन दबाएं और स्पष्ट बोलें, या नीचे लिखें। जनमित्र श्रेणी, तात्कालिकता और डुप्लिकेट की जांच करेगा।",
    selectLanguageLabel: "1. अपनी भाषा चुनें",
    micPromptIdle: "रिकॉर्डिंग शुरू करने के लिए माइक दबाएं",
    micPromptListening: "सुन रहे हैं... अब बोलें। रोकने के लिए फिर से दबाएं।",
    retryBtn: "फिर से रिकॉर्ड करें",
    clearBtn: "साफ करें",
    analyzeBtn: "विश्लेषण और डुप्लिकेट जांचें",
    analyzingBtn: "विश्लेषण हो रहा है...",
    transcriptLabel: "2. शिकायत का पाठ जांचें या सुधारें",
    transcriptPlaceholder: "आपकी बोली गई शिकायत यहाँ दिखेगी, या आप सीधे लिख सकते हैं...",
    locationLabel: "3. क्षेत्र / वार्ड / नज़दीकी स्थान",
    locationPlaceholder: "जैसे: वार्ड 12, गांधी नगर बाजार, सिविल अस्पताल के पास",
    submitBtn: "शिकायत दर्ज करें",
    submittingBtn: "जांच और सबमिट हो रहा है...",
    manualFallbackTitle: "वॉइस पहचान उपलब्ध नहीं है — मैनुअल टाइपिंग का उपयोग करें",
    manualFallbackDesc:
      "आपके ब्राउज़र में स्पीच रिकग्निशन समर्थित नहीं है या माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया नीचे अपनी शिकायत लिखें।",
    successHeading: "धन्यवाद! आपकी शिकायत सफलतापूर्वक दर्ज हो गई",
    successSubheading:
      "आपकी नागरिक शिकायत दर्ज कर ली गई है। स्थिति जानने के लिए नीचे दी गई रसीद संभाल कर रखें या प्रिंट करें।",
    ackTitle: "नागरिक शिकायत पावती (Acknowledgement)",
    ackIdLabel: "शिकायत आईडी",
    ackCategoryLabel: "शिकायत श्रेणी",
    ackSubmittedAtLabel: "दर्ज करने का समय",
    ackPriorityLabel: "प्राथमिकता स्तर",
    ackDepartmentLabel: "संबंधित विभाग",
    ackNextStepLabel: "अगला चरण",
    ackNextStepDesc:
      "आपकी शिकायत अब समीक्षा और संबंधित विभाग को सौंपे जाने के लिए कतार में है। आप अपनी शिकायत आईडी से हर अपडेट देख सकते हैं।",
    ackPrintBtn: "पावती प्रिंट करें",
    ackDownloadBtn: "रसीद डाउनलोड करें",
    trackThisBtn: "लाइव स्थिति देखें",
    reportAnotherBtn: "एक और शिकायत दर्ज करें",
    trackPageTitle: "अपनी शिकायत की यात्रा देखें",
    trackPageSubtitle:
      "6-चरणीय प्रगति देखने के लिए अपनी जनमित्र शिकायत आईडी (जैसे JM-2026-0001) दर्ज करें।",
    trackPlaceholder: "शिकायत आईडी दर्ज करें (जैसे JM-2026-0001)",
    searchBtn: "स्थिति जांचें",
    voiceBrowserHint:
      "वॉइस सुविधा इंटरनेट और माइक्रोफ़ोन एक्सेस के साथ Chrome या Edge ब्राउज़र में सबसे अच्छी काम करती है।",
    replayVoiceBtn: "आवाज़ फिर सुनें",
    muteVoiceBtn: "आवाज़ बंद करें",
    unmuteVoiceBtn: "आवाज़ चालू करें",
    voiceConfirmPrefix: "आपकी शिकायत दर्ज हो गई है। आपकी शिकायत आईडी है",
    trackSpeakIdTitle: "बोलकर शिकायत आईडी बताएं",
    trackListeningId: "शिकायत आईडी सुन रहे हैं... जैसे 'जे एम 2026 0001' बोलें।",
    trackIdParseFailed:
      "बोलकर सही शिकायत आईडी (जैसे JM-2026-0001) नहीं पहचानी जा सकी। कृपया फिर बोलें या मैन्युअल टाइप करें।",
    trackNotFoundSpeech: "इस आईडी से कोई शिकायत नहीं मिली। कृपया जांचें और फिर प्रयास करें।",
    trackStatusSpeechPrefix: "शिकायत",
    trackStatusSpeechCurrent: "की वर्तमान स्थिति है",
    trackStatusSpeechNote: "नवीनतम टिप्पणी:",
    citizenEmptyTitle: "अभी तक कोई शिकायत नहीं। अपनी पहली समस्या दर्ज करें!",
    citizenEmptyDesc:
      "इस ब्राउज़र से दर्ज की गई आपकी शिकायतें त्वरित ट्रैकिंग के लिए यहाँ दिखेंगी।",
    citizenBrowserLocalNotice:
      "केवल इस ब्राउज़र से दर्ज की गई शिकायतें दिखाई जा रही हैं (लोकल स्टोरेज आधारित, यूज़र अकाउंट से जुड़ी नहीं)।",
    speechErrors: {
      unsupported:
        "इस ब्राउज़र में वॉइस पहचान समर्थित नहीं है (Chrome या Edge आज़माएं)। कृपया नीचे टाइप करें।",
      "not-allowed":
        "माइक्रोफ़ोन की अनुमति नहीं मिली। ब्राउज़र सेटिंग से माइक की अनुमति दें या मैन्युअल टाइप करें।",
      "service-not-allowed":
        "इस ब्राउज़र में वॉइस सेवा बंद है। कृपया मैन्युअल टाइप करें।",
      "audio-capture":
        "कोई माइक्रोफ़ोन नहीं मिला। कृपया माइक जोड़ें या मैन्युअल टाइप करें।",
      "no-speech":
        "कोई आवाज़ नहीं सुनाई दी। माइक दबाएं और स्पष्ट बोलें।",
      network:
        "इस ब्राउज़र में वॉइस पहचान के लिए इंटरनेट ज़रूरी है। आप मैन्युअल टाइप कर सकते हैं।",
      timeout:
        "सुनने का समय समाप्त हो गया। फिर से प्रयास करने के लिए माइक दबाएं या टाइप करें।",
      aborted: "",
      unknown:
        "वॉइस सेवा में त्रुटि के कारण रिकॉर्डिंग रुक गई। फिर प्रयास करें या मैन्युअल टाइप करें।",
    },
    generateAppBtn: "आवेदन पत्र तैयार करें",
    regenerateAppBtn: "आवेदन पुनः तैयार करें",
    generatingAppStatus: "आपका आवेदन पत्र तैयार किया जा रहा है...",
    appPreviewTitle: "तैयार औपचारिक आवेदन पत्र",
    appEditHint: "जमा करने से पहले नीचे दिए गए पत्र की समीक्षा या संपादन करें।",
    appAreaChangedHint:
      "क्षेत्र या नाम बदला गया है। पत्र अपडेट करने के लिए पुनः तैयार करें पर क्लिक करें या अपने बदलाव रखें।",
    applicantNameLabel: "आपका नाम (वैकल्पिक)",
    applicantNamePlaceholder: "उदा., रमेशभाई पटेल (खाली छोड़ने पर 'नागरिक' लिखा जाएगा)",
    aiModeGemini: "जेमिनी AI",
    aiModeFallback: "स्मार्ट फ़ॉलबैक",
    copyAppBtn: "आवेदन कॉपी करें",
    copiedAppBtn: "कॉपी हो गया",
    printPdfBtn: "प्रिंट / PDF सहेजें",
    voiceAppReady: "आपका आवेदन पत्र तैयार है। कृपया समीक्षा करें और जमा करें।",
    generateFallbackNotice:
      "अभी औपचारिक पत्र तैयार नहीं हो सका — आप अपनी शिकायत सीधे जमा कर सकते हैं।",
    footerNote:
      "जनमित्र प्रोटोटाइप (टीम JanVox) — एआई-सहायता प्राप्त बहुभाषी शिकायत डेमो। यह वास्तविक नगर निगम प्रणाली से जुड़ा नहीं है।",
  },
  gu: {
    brandName: "જનમિત્ર (JanMitra)",
    tagline: "બોલો. નોંધાવો. ઉકેલ મેળવો.",
    navHome: "હોમ",
    navReport: "ફરિયાદ નોંધાવો",
    navTrack: "ફરિયાદ ટ્રેક કરો",
    navHotspots: "હોટસ્પોટ્સ",
    navDashboard: "નાગરિક પોર્ટલ",
    navAdmin: "એડમિન કન્સોલ",
    heroTitle: "માત્ર બોલીને નાગરિક સમસ્યા નોંધાવો",
    heroSubtitle:
      "લાંબા ફોર્મ ભરવાની જરૂર નથી. ગુજરાતી, હિન્દી કે અંગ્રેજીમાં બોલો — જનમિત્ર તમારી ફરિયાદ લખીને, વર્ગીકરણ કરીને તરત ટ્રેકિંગ આઈડી આપશે.",
    tapToSpeak: "બોલવા માટે માઇક દબાવો",
    reportBtn: "સમસ્યા નોંધાવો",
    trackBtn: "ફરિયાદ ટ્રેક કરો",
    howItWorksTitle: "3 સરળ પગલાંમાં ફરિયાદ નોંધાવો",
    step1Title: "1. ભાષા પસંદ કરો અને માઇક દબાવો",
    step1Desc: "ગુજરાતી, હિન્દી અથવા અંગ્રેજી પસંદ કરો અને મોટું માઇક બટન દબાવો.",
    step2Title: "2. સમસ્યા બોલો અને વિશ્લેષણ તપાસો",
    step2Desc: "લખાણ, શ્રેણી, તાત્કાલિકતા અને સંભવિત ડુપ્લિકેટ ફરિયાદ તપાસો.",
    step3Title: "3. વિસ્તાર લખો અને આઈડી મેળવો",
    step3Desc: "તમારો વિસ્તાર કે વોર્ડ લખો અને તરત બહુભાષી રસીદ અને આઈડી મેળવો.",
    recentTitle: "તાજેતરમાં નોંધાયેલી ફરિયાદો",
    recentSubtitle: "જનમિત્રમાં નોંધાયેલી તાજેતરની જાહેર ફરિયાદો.",
    viewAllBtn: "નાગરિક પોર્ટલ જુઓ",
    reportPageTitle: "અવાજ દ્વારા સ્માર્ટ નાગરિક ફરિયાદ",
    reportPageSubtitle:
      "માઇક દબાવીને સ્પષ્ટ બોલો, અથવા નીચે લખો. જનમિત્ર શ્રેણી, અગ્રતા અને ડુપ્લિકેટની તપાસ કરશે.",
    selectLanguageLabel: "1. તમારી ભાષા પસંદ કરો",
    micPromptIdle: "રેકોર્ડિંગ શરૂ કરવા માઇક દબાવો",
    micPromptListening: "સાંભળી રહ્યા છીએ... હવે બોલો. રોકવા માટે ફરી દબાવો.",
    retryBtn: "ફરી રેકોર્ડ કરો",
    clearBtn: "સાફ કરો",
    analyzeBtn: "વિશ્લેષણ અને ડુપ્લિકેટ તપાસો",
    analyzingBtn: "વિશ્લેષણ થઈ રહ્યું છે...",
    transcriptLabel: "2. તમારી ફરિયાદનું લખાણ તપાસો અથવા સુધારો",
    transcriptPlaceholder: "તમે બોલેલી ફરિયાદ અહીં દેખાશે, અથવા જાતે લખો...",
    locationLabel: "3. વિસ્તાર / વોર્ડ / નજીકનું સ્થળ",
    locationPlaceholder: "દા.ત., વોર્ડ 12, નવરંગપુરા શાળા પાસે, સિવિલ હોસ્પિટલ રોડ",
    submitBtn: "ફરિયાદ સબમિટ કરો",
    submittingBtn: "વિશ્લેષણ અને સબમિટ થઈ રહ્યું છે...",
    manualFallbackTitle: "વોઇસ ઓળખ ઉપલબ્ધ નથી — મેન્યુઅલ ટાઇપિંગ ચાલુ છે",
    manualFallbackDesc:
      "તમારા બ્રાઉઝરમાં સ્પીચ રેકગ્નિશન ઉપલબ્ધ નથી અથવા માઇક્રોફોનની મંજૂરી નથી. કૃપા કરીને નીચે ફરિયાદ લખો.",
    successHeading: "આભાર! તમારી ફરિયાદ સફળતાપૂર્વક નોંધાઈ ગઈ",
    successSubheading:
      "તમારી ફરિયાદ નોંધાઈ ગઈ છે. પ્રગતિ જોવા માટે નીચેની રસીદ સાચવી રાખો અથવા પ્રિન્ટ કરો.",
    ackTitle: "નાગરિક ફરિયાદ પાવતી (Acknowledgement)",
    ackIdLabel: "ફરિયાદ આઈડી",
    ackCategoryLabel: "ફરિયાદ શ્રેણી",
    ackSubmittedAtLabel: "નોંધણી તારીખ અને સમય",
    ackPriorityLabel: "અગ્રતા સ્તર",
    ackDepartmentLabel: "સંબંધિત વિભાગ",
    ackNextStepLabel: "આગળનું પગલું",
    ackNextStepDesc:
      "તમારી ફરિયાદ હવે સમીક્ષા અને સંબંધિત વિભાગને સોંપવા માટે કતારમાં છે. તમે તમારા ફરિયાદ આઈડીથી દરેક અપડેટ જોઈ શકો છો.",
    ackPrintBtn: "પાવતી પ્રિન્ટ કરો",
    ackDownloadBtn: "રસીદ ડાઉનલોડ કરો",
    trackThisBtn: "લાઇવ સ્થિતિ જુઓ",
    reportAnotherBtn: "બીજી ફરિયાદ નોંધાવો",
    trackPageTitle: "તમારી ફરિયાદની યાત્રા ટ્રેક કરો",
    trackPageSubtitle:
      "6-તબક્કાની પ્રગતિ જોવા માટે તમારો જનમિત્ર ફરિયાદ આઈડી (દા.ત. JM-2026-0001) દાખલ કરો.",
    trackPlaceholder: "ફરિયાદ આઈડી લખો (દા.ત. JM-2026-0001)",
    searchBtn: "સ્થિતિ જુઓ",
    voiceBrowserHint:
      "વોઇસ સુવિધા ઇન્ટરનેટ અને માઇક્રોફોન એક્સેસ સાથે Chrome અથવા Edge બ્રાઉઝરમાં શ્રેષ્ઠ કાર્ય કરે છે.",
    replayVoiceBtn: "ફરીથી સાંભળો",
    muteVoiceBtn: "અવાજ બંધ કરો",
    unmuteVoiceBtn: "અવાજ ચાલુ કરો",
    voiceConfirmPrefix: "તમારી ફરિયાદ નોંધાઈ ગઈ છે. તમારો ફરિયાદ આઈડી છે",
    trackSpeakIdTitle: "બોલીને ફરિયાદ આઈડી જણાવો",
    trackListeningId: "ફરિયાદ આઈડી સાંભળી રહ્યા છીએ... જેમ કે 'JM 2026 0001' બોલો.",
    trackIdParseFailed:
      "યોગ્ય ફરિયાદ આઈડી (દા.ત. JM-2026-0001) ઓળખાયો નથી. ફરી બોલો અથવા જાતે લખો.",
    trackNotFoundSpeech: "આ આઈડી સાથે કોઈ ફરિયાદ મળી નથી. કૃપા કરીને તપાસીને ફરી પ્રયાસ કરો.",
    trackStatusSpeechPrefix: "ફરિયાદ",
    trackStatusSpeechCurrent: "ની હાલની સ્થિતિ છે",
    trackStatusSpeechNote: "તાજેતરની નોંધ:",
    citizenEmptyTitle: "હજુ સુધી કોઈ ફરિયાદ નથી. તમારી પહેલી સમસ્યા નોંધાવો!",
    citizenEmptyDesc:
      "આ બ્રાઉઝરમાંથી નોંધાવેલી ફરિયાદો ઝડપી ટ્રેકિંગ માટે અહીં દેખાશે.",
    citizenBrowserLocalNotice:
      "ફક્ત આ બ્રાઉઝરમાંથી નોંધાવેલી ફરિયાદો બતાવવામાં આવી રહી છે (લોકલ સ્ટોરેજ આધારિત, યુઝર એકાઉન્ટ નથી).",
    speechErrors: {
      unsupported:
        "આ બ્રાઉઝરમાં વોઇસ ઓળખ ઉપલબ્ધ નથી (Chrome અથવા Edge વાપરો). કૃપા કરીને જાતે લખો.",
      "not-allowed":
        "માઇક્રોફોનની મંજૂરી મળી નથી. બ્રાઉઝર સેટિંગમાં મંજૂરી આપો અથવા જાતે લખો.",
      "service-not-allowed":
        "આ બ્રાઉઝરમાં વોઇસ સેવા બંધ છે. કૃપા કરીને જાતે લખો.",
      "audio-capture":
        "કોઈ માઇક્રોફોન મળ્યો નથી. કૃપા કરીને માઇક્રોફોન જોડો અથવા જાતે લખો.",
      "no-speech":
        "કોઈ અવાજ સંભળાયો નથી. માઇક દબાવીને સ્પષ્ટ બોલો.",
      network:
        "વોઇસ ઓળખ માટે ઇન્ટરનેટ જરૂરી છે. તમે જાતે ફરિયાદ લખી શકો છો.",
      timeout:
        "સાંભળવાનો સમય પૂરો થયો. ફરી પ્રયાસ કરવા માઇક દબાવો અથવા જાતે લખો.",
      aborted: "",
      unknown:
        "વોઇસ સેવામાં ખામીને કારણે રેકોર્ડિંગ અટકી ગયું. ફરી પ્રયાસ કરો અથવા જાતે લખો.",
    },
    generateAppBtn: "અરજી પત્ર તૈયાર કરો",
    regenerateAppBtn: "અરજી ફરીથી બનાવો",
    generatingAppStatus: "તમારી અરજી તૈયાર થઈ રહી છે...",
    appPreviewTitle: "તૈયાર કરેલ ઔપચારિક અરજી પત્ર",
    appEditHint: "સબમિટ કરતા પહેલા નીચેના પત્રની સમીક્ષા કરો અથવા ફેરફાર કરો.",
    appAreaChangedHint:
      "વિસ્તાર અથવા નામ બદલાયું છે. પત્ર અપડેટ કરવા માટે ફરીથી બનાવો પર ક્લિક કરો અથવા તમારા ફેરફારો રાખો.",
    applicantNameLabel: "તમારું નામ (વૈકલ્પિક)",
    applicantNamePlaceholder: "દા.ત., રમેશભાઈ પટેલ (ખાલી રાખશો તો 'નાગરિક' લખાશે)",
    aiModeGemini: "જેમિની AI",
    aiModeFallback: "સ્માર્ટ ફોલબેક",
    copyAppBtn: "અરજી કોપી કરો",
    copiedAppBtn: "કોપી થઈ ગયું",
    printPdfBtn: "પ્રિન્ટ / PDF સાચવો",
    voiceAppReady: "તમારી અરજી તૈયાર છે. કૃપા કરીને સમીક્ષા કરો અને સબમિટ કરો.",
    generateFallbackNotice:
      "હાલમાં ઔપચારિક પત્ર તૈયાર થઈ શક્યો નથી — તમે તમારી ફરિયાદ સીધી સબમિટ કરી શકો છો.",
    footerNote:
      "જનમિત્ર પ્રોટોટાઇપ (ટીમ JanVox) — AI આધારિત બહુભાષી ફરિયાદ ડેમો. આ વાસ્તવિક મ્યુનિસિપલ સિસ્ટમ સાથે જોડાયેલ નથી.",
  },
};

export function getTranslation(lang) {
  return TRANSLATIONS[lang] || TRANSLATIONS.en;
}

export function getLanguageMeta(code) {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}
