import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { GoogleAuthProvider, getRedirectResult, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut, type User } from 'firebase/auth';
import { ArrowLeft, ArrowUpRight, BadgeCheck, Bell, Building2, CalendarDays, CheckCircle2, ChevronDown, CircleHelp, ClipboardList, FileBadge, FileText, Globe2, HandCoins, HeartHandshake, LayoutDashboard, Leaf, LogOut, MapPin, Menu, Plus, Search, ShieldCheck, Trash2, Users, Wallet, X } from 'lucide-react';
import { auth, db, firebaseConfigured } from './firebase';
import { MemberIDPortal, MemberVerifyPage, NgoAdminPortal } from './MemberIDPortal';
import { NgoWorkspacePortal } from './NgoWorkspace';
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query as firestoreQuery, serverTimestamp, setDoc, where, runTransaction, Timestamp, updateDoc, deleteField } from 'firebase/firestore';

const SUPER_ADMIN_EMAILS = ['ngogrant454@gmail.com', 'zaradigitalseva@gmail.com'];
const isSuperAdmin = (user: User | null) => Boolean(user?.email && SUPER_ADMIN_EMAILS.includes(user.email.trim().toLowerCase()));

type Language = 'en' | 'hi';
type Section = 'overview' | 'ngos' | 'members' | 'finance' | 'events' | 'documents' | 'subscriptions';
const copy = {
  en: { tagline: 'Stronger communities. Better impact.', overview: 'Overview', ngos: 'NGO Directory', members: 'Members & Volunteers', finance: 'Donations & Expenses', events: 'Programs & Events', documents: 'Reports & Certificates', subscriptions: 'Subscriptions', welcome: 'Good morning 👋', intro: 'Here is what is happening across your NGO workspace.', totalDonations: 'Total donations', expenses: 'Total expenses', membersCount: 'Members & volunteers', programs: 'Programs this month', recent: 'Recent activity', quick: 'Quick actions', register: 'Register an NGO', addMember: 'Add a member', recordDonation: 'Record donation', createEvent: 'Create an event', directory: 'NGO directory', viewAll: 'View all', active: 'Active', pending: 'Pending review', draft: 'Draft', month: 'This month', activityTitle: 'Your impact at a glance', activityText: 'Keep your team, community and finances in one place.', registerTitle: 'Register your NGO', orgName: 'NGO / organization name', contactName: 'Contact person', email: 'Email address', phone: 'Phone number', state: 'State', mission: 'Short mission / purpose', submit: 'Submit registration', cancel: 'Cancel', registrationNote: 'New registrations are reviewed after subscription payment is submitted. Approval is manual.', saved: 'Registration saved in this demo. Connect Firebase to enable secure saving.', language: 'Language', dashboard: 'Dashboard', platform: 'Platform workspace', setup: 'Firebase setup needed', setupText: 'Firebase is not configured. Set the All NGO Connect environment variables before using real records.', seeSetup: 'View setup guide', subscriptionNote: 'UPI payment verification and activation are manual and must be implemented before launch.', noData: 'No live records yet', demo: 'Live Firebase data', search: 'Search NGOs, members…', all: 'All activity', registered: 'Registered', volunteers: 'Volunteers', donatedBy: 'Community contributions', expenseBy: 'Program spending', event1: 'Community health camp', event2: 'Youth skills workshop', event3: 'Winter relief distribution', status: 'Status', plan: 'Plan', amount: 'Amount', due: 'Next renewal', homePostsTitle: "Post text and images on the homepage", homePostsHelp: "This post will be visible to all website visitors on the homepage. Only the Super Admin can add or remove posts.", postText: "Post text", postPlaceholder: "Write your announcement, update or message here…", addImage: "Add image (optional)", imageReady: "Image is ready. Click the button to publish the post.", imageNotReady: "Image could not be prepared.", posting: "Publishing…", publishPost: "Publish on homepage", deletePost: "Delete post", noPosts: "There are no homepage posts yet.", messageBarTitle: "Colorful scrolling text", messageBarHelp: "This message scrolls automatically below the homepage heading. Only the Super Admin can add or remove it.", messageText: "Message text", messagePlaceholder: "Example: NGO registration is open — join today", color: "Color", rainbow: "Rainbow", blue: "Blue", green: "Green", orange: "Orange", purple: "Purple", saving: "Saving…", addText: "Add text", noTicker: "There are no scrolling messages yet.", firebaseLoadError: "Could not load Firebase data", loadingFirebase: "Loading live data from Firebase…", donationRecords: "donation records", expenseRecords: "expense records", memberList: "Member list", private: "Private", forNgoAdmin: "For the respective NGO admin", recentFirebase: "Recent records saved in Firebase", getMoving: "Get things moving", addOrganization: "Add a new organization", growTeam: "Grow your team", trackContributions: "Track contributions", planNext: "Plan what comes next", organizationsFirebase: "Organizations saved in Firebase", organization: "Organization", location: "Location", memberListColumn: "Member list", registerHelp: "Register a new organization", openFinance: "Open donation and expense management", openEvents: "Open program management", openDocuments: "Open reports and documents", subscriptionStatus: "NGO registration and payment verification status from Firebase.", listFirebase: "This list is loaded from live Firebase records.", privateMembers: "Member list is private", noNgoFound: "No NGOs found", searchAgain: "Try another name or clear your search.", clearSearch: "Clear search", noActiveNgo: "There are no active NGOs yet", emptyNgoHelp: "A registration appears here after UPI payment is verified and an admin activates it. Open Subscriptions to review pending registrations.", reviewPayments: "Review registrations / payments", type: "Type", ngo: "NGO", category: "Category", date: "Date", details: "Details", title: "Title", event: "Program", place: "Location", statusLabel: "Status", link: "Link", open: "Open", registrationPayment: "NGO registration / payment", verifyUtr: "Check the UTR against bank or UPI records. Approve only after the payment is verified.", payment: "Payment", action: "Action", days: "days", utrMissing: "UTR not provided", changeUtr: "Change UTR", enterUtr: "Enter UTR", processing: "Processing…", verifyLive: "Verify payment / Activate LIVE", paymentVerified: "LIVE · Payment verified", rejected: "Rejected", postPreview: "Post image preview", noticeDelete: "Delete message", noRecords: "No records yet", footer: 'Built for grassroots organizations' },
  hi: { tagline: 'मजबूत समुदाय। बेहतर बदलाव।', overview: 'डैशबोर्ड', ngos: 'NGO सूची', members: 'सदस्य और स्वयंसेवक', finance: 'दान और खर्च', events: 'कार्यक्रम और इवेंट', documents: 'रिपोर्ट और प्रमाणपत्र', subscriptions: 'सब्सक्रिप्शन', welcome: 'सुप्रभात 👋', intro: 'आपके NGO कार्यक्षेत्र की ताज़ा जानकारी यहाँ है।', totalDonations: 'कुल दान', expenses: 'कुल खर्च', membersCount: 'सदस्य और स्वयंसेवक', programs: 'इस महीने के कार्यक्रम', recent: 'हाल की गतिविधियाँ', quick: 'जल्दी करें', register: 'NGO रजिस्टर करें', addMember: 'सदस्य जोड़ें', recordDonation: 'दान दर्ज करें', createEvent: 'कार्यक्रम बनाएँ', directory: 'NGO सूची', viewAll: 'सभी देखें', active: 'सक्रिय', pending: 'जाँच बाकी', draft: 'ड्राफ्ट', month: 'इस महीने', activityTitle: 'आपके काम की एक झलक', activityText: 'टीम, समुदाय और हिसाब-किताब एक जगह रखें।', registerTitle: 'अपना NGO रजिस्टर करें', orgName: 'NGO / संस्था का नाम', contactName: 'संपर्क व्यक्ति', email: 'ईमेल पता', phone: 'मोबाइल नंबर', state: 'राज्य', mission: 'संस्था का उद्देश्य', submit: 'रजिस्ट्रेशन भेजें', cancel: 'रद्द करें', registrationNote: 'सब्सक्रिप्शन भुगतान भेजने के बाद नए रजिस्ट्रेशन की मैनुअल जाँच होगी।', saved: 'डेमो में रजिस्ट्रेशन दर्ज हुआ। सुरक्षित सेविंग के लिए Firebase जोड़ें।', language: 'भाषा', dashboard: 'डैशबोर्ड', platform: 'प्लेटफ़ॉर्म कार्यक्षेत्र', setup: 'Firebase सेटअप बाकी', setupText: 'Firebase सेटअप उपलब्ध नहीं है। असली रिकॉर्ड के लिए All NGO Connect के environment variables जाँचें।', seeSetup: 'सेटअप गाइड देखें', subscriptionNote: 'UPI भुगतान की जाँच और NGO सक्रिय करना मैनुअल होगा; लॉन्च से पहले इसे बनाना ज़रूरी है।', noData: 'अभी लाइव रिकॉर्ड नहीं हैं', demo: 'लाइव Firebase डेटा', search: 'NGO, सदस्य खोजें…', all: 'सभी गतिविधियाँ', registered: 'रजिस्टर', volunteers: 'स्वयंसेवक', donatedBy: 'समुदाय का योगदान', expenseBy: 'कार्यक्रम पर खर्च', event1: 'सामुदायिक स्वास्थ्य शिविर', event2: 'युवाओं के कौशल की कार्यशाला', event3: 'सर्दियों में राहत वितरण', status: 'स्थिति', plan: 'प्लान', amount: 'राशि', due: 'अगला नवीनीकरण', homePostsTitle: "होम पेज पर टेक्स्ट और इमेज पोस्ट करें", homePostsHelp: "यह पोस्ट होम पेज पर सभी वेबसाइट विज़िटर को दिखेगी। केवल Super Admin पोस्ट जोड़ या हटा सकता है।", postText: "पोस्ट का टेक्स्ट", postPlaceholder: "यहाँ अपनी सूचना, घोषणा या संदेश लिखें…", addImage: "इमेज जोड़ें (वैकल्पिक)", imageReady: "इमेज तैयार है। पोस्ट करने के लिए बटन दबाएँ।", imageNotReady: "इमेज तैयार नहीं हुई।", posting: "पोस्ट हो रही है…", publishPost: "होम पेज पर पोस्ट करें", deletePost: "पोस्ट हटाएँ", noPosts: "अभी कोई होम पेज पोस्ट नहीं है।", messageBarTitle: "रंगीन स्क्रॉलिंग टेक्स्ट", messageBarHelp: "यह सूचना होम पेज पर हेडिंग के नीचे अपने-आप चलेगी। इसे केवल Super Admin जोड़ या हटा सकता है।", messageText: "सूचना का टेक्स्ट", messagePlaceholder: "जैसे: NGO रजिस्ट्रेशन शुरू है — आज ही जुड़ें", color: "रंग", rainbow: "रंग-बिरंगा", blue: "नीला", green: "हरा", orange: "नारंगी", purple: "बैंगनी", saving: "सेव हो रहा है…", addText: "टेक्स्ट जोड़ें", noTicker: "अभी कोई स्क्रॉलिंग सूचना नहीं है।", firebaseLoadError: "Firebase डेटा लोड नहीं हुआ", loadingFirebase: "Firebase से असली डेटा लोड हो रहा है…", donationRecords: "दान रिकॉर्ड", expenseRecords: "खर्च रिकॉर्ड", memberList: "सदस्य सूची", private: "निजी", forNgoAdmin: "संबंधित NGO Admin के लिए", recentFirebase: "Firebase में सेव हाल के रिकॉर्ड", getMoving: "काम जल्दी शुरू करें", addOrganization: "नई संस्था जोड़ें", growTeam: "टीम में लोगों को जोड़ें", trackContributions: "दान और खर्च का हिसाब", planNext: "अगला कार्यक्रम प्लान करें", organizationsFirebase: "Firebase में सेव संस्थाएँ", organization: "संस्था", location: "स्थान", memberListColumn: "सदस्य सूची", registerHelp: "नई संस्था जोड़ें", openFinance: "दान और खर्च प्रबंधन खोलें", openEvents: "कार्यक्रम प्रबंधन खोलें", openDocuments: "रिपोर्ट और दस्तावेज़ खोलें", subscriptionStatus: "Firebase से NGO रजिस्ट्रेशन और भुगतान सत्यापन की स्थिति।", listFirebase: "यह सूची Firebase के असली रिकॉर्ड से आती है।", privateMembers: "सदस्य सूची निजी है", noNgoFound: "कोई NGO नहीं मिला", searchAgain: "दूसरा नाम खोजें या खोज साफ़ करें।", clearSearch: "खोज साफ़ करें", noActiveNgo: "अभी कोई सक्रिय NGO नहीं है", emptyNgoHelp: "नई NGO रजिस्ट्रेशन यहाँ तभी दिखेगी जब UPI भुगतान सत्यापित करके Admin उसे सक्रिय करेगा। लंबित रजिस्ट्रेशन देखने के लिए Subscriptions खोलें।", reviewPayments: "रजिस्ट्रेशन / भुगतान देखें", type: "प्रकार", ngo: "NGO", category: "श्रेणी", date: "तारीख", details: "विवरण", title: "शीर्षक", event: "कार्यक्रम", place: "स्थान", statusLabel: "स्थिति", link: "लिंक", open: "खोलें", registrationPayment: "NGO रजिस्ट्रेशन / भुगतान", verifyUtr: "UTR को बैंक/UPI रिकॉर्ड से जाँचें। भुगतान सत्यापित होने के बाद ही Approve करें।", payment: "भुगतान", action: "कार्रवाई", days: "दिन", utrMissing: "UTR नहीं दिया", changeUtr: "UTR बदलें", enterUtr: "UTR दर्ज करें", processing: "प्रोसेस हो रहा है…", verifyLive: "भुगतान सत्यापित / LIVE करें", paymentVerified: "LIVE · भुगतान सत्यापित", rejected: "रिजेक्ट किया गया", postPreview: "पोस्ट इमेज पूर्वावलोकन", noticeDelete: "सूचना हटाएँ", noRecords: "अभी कोई रिकॉर्ड नहीं है", footer: 'जमीनी स्तर पर काम करने वाली संस्थाओं के लिए' }
};
const nav = [
  { id: 'overview' as const, icon: LayoutDashboard, key: 'overview' as const }, { id: 'ngos' as const, icon: HeartHandshake, key: 'ngos' as const },
  { id: 'finance' as const, icon: Wallet, key: 'finance' as const },
  { id: 'events' as const, icon: CalendarDays, key: 'events' as const }, { id: 'documents' as const, icon: FileText, key: 'documents' as const },
  { id: 'subscriptions' as const, icon: BadgeCheck, key: 'subscriptions' as const }
];
type DashboardNgo = { id: string; name: string; type: string; city: string; status: string; ownerUid: string; people: number | null; imageData?: string; mission?: string; state?: string };
type DashboardRecord = Record<string, any> & { id: string };
type SubscriptionPlan = { id: string; name: string; price: number; durationDays: number; description: string; active: boolean };



function compressDashboardImage(file: File, maxOutputLength = 150000): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) { reject(new Error('कृपया इमेज फ़ाइल चुनें।')); return; }
    if (file.size > 20 * 1024 * 1024) { reject(new Error('मूल इमेज 20 MB से छोटी होनी चाहिए।')); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('इमेज पढ़ी नहीं जा सकी।'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('इमेज फ़ाइल खुल नहीं सकी।'));
      image.onload = () => {
        const canvas = document.createElement('canvas');
        const maxWidth = 1000;
        const maxHeight = 560;
        const scale = Math.min(1, maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
        let width = Math.max(1, Math.round(image.naturalWidth * scale));
        let height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) { reject(new Error('इमेज प्रोसेस नहीं हो सकी।')); return; }
        let result = '';
        // Resize and compress until the stored data is small enough for Firestore.
        for (let attempt = 0; attempt < 8; attempt++) {
          canvas.width = width;
          canvas.height = height;
          context.clearRect(0, 0, width, height);
          context.drawImage(image, 0, 0, width, height);
          const quality = [0.72, 0.64, 0.56, 0.48, 0.42, 0.38, 0.34, 0.3][attempt];
          result = canvas.toDataURL('image/jpeg', quality);
          if (result.length <= maxOutputLength) break;
          width = Math.max(320, Math.round(width * 0.82));
          height = Math.max(180, Math.round(height * 0.82));
        }
        if (!result || result.length > Math.round(maxOutputLength * 1.4)) {
          reject(new Error('इमेज छोटी नहीं हो पाई। कृपया दूसरी या कम साइज़ की इमेज चुनें।'));
          return;
        }
        resolve(result);
      };
      image.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}


const INDIA_STATES_AND_UTS = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal',
  'Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry'
] as const;

type PublicHomeProps = {
  language: Language;
  setLanguage: (language: Language) => void;
  authUser: User | null;
  onLogin: () => void;
  onLogout: () => void;
  authError: string;
};

function PublicNgoSite({ language, setLanguage, ngoId, authUser, onLogin }: { language: Language; setLanguage: (language: Language) => void; ngoId: string; authUser: User | null; onLogin: () => void }) {
  const hi = language === 'hi';
  const [ngo, setNgo] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [team, setTeam] = useState<Record<string, any>[]>([]);
  const [publicEvents, setPublicEvents] = useState<Record<string, any>[]>([]);
  const [publicDocuments, setPublicDocuments] = useState<Record<string, any>[]>([]);
  const [publicFinance, setPublicFinance] = useState<Record<string, any>[]>([]);
  const [ngoHeaderSlideIndex, setNgoHeaderSlideIndex] = useState(0);
  const ngoHeaderSlides = [
    'https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?auto=format&fit=crop&w=1600&q=75',
    'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1600&q=75',
    'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=1600&q=75'
  ];
  useEffect(() => {
    const timer = window.setInterval(() => setNgoHeaderSlideIndex(index => (index + 1) % ngoHeaderSlides.length), 5000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    let active = true;
    const unsubscribeTeam = onSnapshot(firestoreQuery(collection(db, 'ngoMembers'), where('ngoId', '==', ngoId), where('approvalStatus', '==', 'APPROVED')), snapshot => {
      if (!active) return;
      setTeam(snapshot.docs.map(item => ({ id: item.id, ...item.data() } as Record<string, any>)).filter(person => person.approvalStatus === 'APPROVED' && String(person.status || 'ACTIVE').toUpperCase() === 'ACTIVE').sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''))));
    }, () => { if (active) setTeam([]); });
    const unsubscribeEvents = onSnapshot(firestoreQuery(collection(db, 'ngoEvents'), where('ngoId', '==', ngoId), where('approvalStatus', '==', 'APPROVED')), snapshot => setPublicEvents(snapshot.docs.map(d => ({id:d.id,...d.data()} as Record<string, any>)).filter(row => row.approvalStatus === 'APPROVED').sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')))), () => setPublicEvents([]));
    const unsubscribeDocuments = onSnapshot(firestoreQuery(collection(db, 'ngoDocuments'), where('ngoId', '==', ngoId), where('approvalStatus', '==', 'APPROVED')), snapshot => setPublicDocuments(snapshot.docs.map(d => ({id:d.id,...d.data()} as Record<string, any>)).filter(row => row.approvalStatus === 'APPROVED')), () => setPublicDocuments([]));
    const unsubscribeFinance = onSnapshot(firestoreQuery(collection(db, 'ngoTransactions'), where('ngoId', '==', ngoId), where('approvalStatus', '==', 'APPROVED')), snapshot => setPublicFinance(snapshot.docs.map(d => ({id:d.id,...d.data()} as Record<string, any>)).filter(row => row.approvalStatus === 'APPROVED').sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))), () => setPublicFinance([]));
    const unsubscribeNgo = onSnapshot(doc(db, 'ngos', ngoId), snapshot => {
      if (!active) return;
      if (!snapshot.exists() || !['LIVE', 'ACTIVE', 'APPROVED'].includes(String(snapshot.data().status || '').toUpperCase())) { setFailed(true); setNgo(null); }
      else {
        setFailed(false);
        const record: Record<string, any> = { id: snapshot.id, ...snapshot.data() };
        setNgo(record);
        // Set the public profile's metadata only after an active NGO record is confirmed.
        const profileName = String(record.name || record.ngoName || 'NGO').trim();
        const profileMission = String(record.mission || record.description || 'Community organization profile and public information').trim();
        const profilePlace = [record.district || record.city, record.state].filter(Boolean).map(String).join(', ');
        const profileDescription = (profileName + (profilePlace ? ' — NGO in ' + profilePlace : '') + '. ' + profileMission)
          .replace(/\s+/g, ' ').slice(0, 300);
        document.title = profileName + (profilePlace ? ' | NGO in ' + profilePlace : ' | NGO Profile') + ' | All NGO Connect';
        const setProfileMeta = (selector: string, attr: string, value: string) => {
          let element = document.head.querySelector(selector) as HTMLMetaElement | null;
          if (!element) {
            element = document.createElement('meta');
            const match = selector.match(/\[(name|property)="([^"]+)"\]/);
            if (match) element.setAttribute(match[1], match[2]);
            document.head.appendChild(element);
          }
          element.setAttribute(attr, value);
        };
        setProfileMeta('meta[name="description"]', 'content', profileDescription);
        setProfileMeta('meta[property="og:title"]', 'content', document.title);
        setProfileMeta('meta[property="og:description"]', 'content', profileDescription);
        setProfileMeta('meta[name="twitter:title"]', 'content', document.title);
        setProfileMeta('meta[name="twitter:description"]', 'content', profileDescription);
        setProfileMeta('meta[name="robots"]', 'content', 'index, follow, max-image-preview:large');
        const profileUrl = 'https://ngo-connect-jet.vercel.app/ngo/' + encodeURIComponent(snapshot.id);
        setProfileMeta('meta[property="og:url"]', 'content', profileUrl);
        let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
        if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
        canonical.href = profileUrl;
        let profileSchema = document.head.querySelector('#ngo-profile-jsonld') as HTMLScriptElement | null;
        if (!profileSchema) { profileSchema = document.createElement('script'); profileSchema.id = 'ngo-profile-jsonld'; profileSchema.type = 'application/ld+json'; document.head.appendChild(profileSchema); }
        profileSchema.textContent = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'NGO',
          name: profileName,
          url: profileUrl,
          description: profileDescription,
          areaServed: profilePlace || undefined,
          parentOrganization: { '@type': 'Organization', name: 'All NGO Connect', url: 'https://ngo-connect-jet.vercel.app/' }
        });
      }
      setLoading(false);
    }, () => { if (active) { setFailed(true); setLoading(false); } });
    return () => { active = false; unsubscribeTeam(); unsubscribeEvents(); unsubscribeDocuments(); unsubscribeFinance(); unsubscribeNgo(); };
  }, [ngoId]);
  const name = String(ngo?.name || ngo?.ngoName || 'NGO');
  const logo = String(ngo?.imageData || ngo?.registrationFormData?.imageData || '');
  const mission = String(ngo?.mission || ngo?.description || '');
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [memberBusy, setMemberBusy] = useState(false);
  const [memberMessage, setMemberMessage] = useState('');
  const [memberPhoto, setMemberPhoto] = useState('');
  const [memberForm, setMemberForm] = useState({ name: '', fatherName: '', phone: '', address: '' });
  const submitMemberRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!authUser) { setMemberMessage(hi ? 'आवेदन देने के लिए पहले Google से लॉगिन करें।' : 'Please sign in with Google before applying.'); onLogin(); return; }
    if (!firebaseConfigured) { setMemberMessage(hi ? 'Firebase सेटअप उपलब्ध नहीं है।' : 'Firebase is not configured.'); return; }
    if (!memberPhoto) { setMemberMessage(hi ? 'कृपया अपनी फोटो चुनें।' : 'Please choose your photo.'); return; }
    const adminWhatsApp = String(ngo?.adminWhatsApp || '').replace(/\D/g, '');
    const fee = Number(ngo?.memberFee || 0);
    if (!/^\d{10,15}$/.test(adminWhatsApp)) { setMemberMessage(hi ? 'इस NGO Admin ने सही WhatsApp नंबर सेट नहीं किया है।' : 'This NGO admin has not configured a valid WhatsApp number.'); return; }
    const applicantPhone = memberForm.phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    const adminPhone = adminWhatsApp.replace(/^91(?=\d{10}$)/, '');
    if (applicantPhone.length < 10 || applicantPhone.length > 15) { setMemberMessage(hi ? 'अपना सही मोबाइल नंबर डालें।' : 'Enter your own valid mobile number.'); return; }
    if (applicantPhone === adminPhone) { setMemberMessage(hi ? 'आपने NGO Admin का नंबर डाला है। कृपया सदस्य का अपना मोबाइल नंबर डालें।' : 'That is the NGO admin number. Please enter the member’s own mobile number.'); return; }
    if (!Number.isFinite(fee) || fee < 1) { setMemberMessage(hi ? 'इस NGO ने सदस्यता फीस सेट नहीं की है।' : 'This NGO has not set a membership fee.'); return; }
    setMemberBusy(true); setMemberMessage('');
    try {
      const ref = await addDoc(collection(db, 'memberApplications'), {
        ngoId, ngoName: name, applicantUid: authUser.uid, applicantEmail: authUser.email || '',
        name: memberForm.name.trim(), fatherName: memberForm.fatherName.trim(),
        phone: memberForm.phone.trim(), address: memberForm.address.trim(), photoData: memberPhoto,
        feeAmount: fee, status: 'PENDING_PAYMENT', createdAt: serverTimestamp()
      });
      const message = (hi ? 'नया सदस्य आवेदन आया है।\nNGO: ' : 'New membership application received.\nNGO: ') + name +
        '\n' + (hi ? 'नाम: ' : 'Name: ') + memberForm.name.trim() +
        '\n' + (hi ? 'पिता/अभिभावक: ' : 'Father/guardian: ') + memberForm.fatherName.trim() +
        '\n' + (hi ? 'मोबाइल: ' : 'Mobile: ') + memberForm.phone.trim() +
        '\n' + (hi ? 'पता: ' : 'Address: ') + memberForm.address.trim() +
        '\n' + (hi ? 'सदस्यता फीस: ₹' : 'Membership fee: ₹') + fee +
        '\n' + (hi ? 'आवेदन नंबर: ' : 'Application ID: ') + ref.id +
        '\n' + (hi ? 'भुगतान प्राप्त होने पर NGO Admin पोर्टल में फीस जाँचकर Approve करें।' : 'After receiving payment, verify the fee and approve in the NGO Admin portal.');
      setMemberMessage(hi ? 'आवेदन जमा हो गया। WhatsApp खुलेगा; संदेश भेजने के लिए WhatsApp में Send दबाएँ। फीस मिलने के बाद NGO Admin मंज़ूर करेगा।' : 'Application submitted. WhatsApp will open; press Send in WhatsApp to deliver the message. The NGO admin will approve after receiving the fee.');
      window.location.href = 'https://wa.me/' + adminWhatsApp + '?text=' + encodeURIComponent(message);
      setMemberForm({ name: '', fatherName: '', phone: '', address: '' }); setMemberPhoto('');
    } catch (error) {
      setMemberMessage(error instanceof Error ? error.message : (hi ? 'आवेदन सेव नहीं हुआ। Firebase Rules जाँचें।' : 'Could not save the application. Check Firebase rules.'));
    } finally { setMemberBusy(false); }
  };
  return <div className="public-site ngo-directory-site" style={{ minHeight: '100vh', background: 'linear-gradient(145deg,#eef2ff 0%,#fdf2f8 48%,#ecfeff 100%)' }}>
    <header className="public-header ngo-individual-site-header" style={{ minHeight: 104, position: "relative", overflow: "hidden" }}><img className="ngo-header-slider-image" src={ngoHeaderSlides[ngoHeaderSlideIndex]} alt="" aria-hidden="true" /><a className="public-brand ngo-individual-brand" href="/ngo-list" aria-label={name + ' home'}>{logo ? <img src={logo} alt={name + ' logo'} style={{ width: 54, height: 54, objectFit: 'contain', background: '#fff', borderRadius: 12, padding: 4, boxShadow: '0 3px 10px rgba(2,132,199,.18)' }}/> : <span className="brand-mark">{name.slice(0,2).toUpperCase()}</span>}<span className="brand-name-stack"><span className="brand-name-banner"><span>{name}</span></span></span></a><div className="public-actions"><button className="language-button" onClick={() => setLanguage(hi ? 'en' : 'hi')}>{hi ? 'English' : 'हिन्दी'}</button><a className="outline-button" href="/ngo-list">{hi ? 'सभी NGO' : 'All NGOs'}</a><a className="primary-button" href="/">{hi ? 'मुख्य पेज' : 'Home'} <ArrowUpRight size={17}/></a><nav className="ngo-section-nav" aria-label={hi ? 'NGO अनुभाग' : 'NGO sections'}><a href="#ngo-about">{hi ? 'हमारे बारे में' : 'About'}</a><a href="#ngo-team">{hi ? 'टीम' : 'Team'}</a><a href="#ngo-events">{hi ? 'कार्यक्रम' : 'Events'}</a><a href="#ngo-reports">{hi ? 'रिपोर्ट' : 'Reports'}</a><a href="#ngo-finance">{hi ? 'दान/खर्च' : 'Finance'}</a></nav>{!loading && !failed && ngo && <><button type="button" className="primary-button ngo-header-join-button" onClick={() => { if (!authUser) { onLogin(); return; } setMemberMessage(''); setMemberModalOpen(true); }}><Users size={17}/>{hi ? 'सदस्य बनें' : 'Become a Member'} <ArrowUpRight size={16}/></button><button type="button" className="outline-button ngo-header-donate-button" onClick={() => { if (!authUser) { onLogin(); return; } document.getElementById('ngo-finance')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}><HandCoins size={17}/>{hi ? 'दान करें' : 'Donate'} <ArrowUpRight size={16}/></button></>}</div></header>
    <main className="ngo-directory-main" style={{ maxWidth: 1050 }}><a className="directory-back-link" href="/ngo-list"><ArrowLeft size={17}/>{hi ? 'सभी NGO की सूची पर वापस जाएँ' : 'Back to all NGOs'}</a>
      {loading ? <div className="ngo-directory-empty"><span className="directory-loader"/><p>{hi ? 'NGO की साइट खुल रही है…' : 'Opening NGO website…'}</p></div> : failed || !ngo ? <div className="ngo-directory-empty"><Building2 size={34}/><strong>{hi ? 'यह NGO साइट उपलब्ध नहीं है' : 'This NGO site is unavailable'}</strong><p>{hi ? 'संभव है NGO अभी सक्रिय न हो।' : 'This NGO may not be active yet.'}</p><a className="primary-button" href="/ngo-list">{hi ? 'NGO सूची देखें' : 'Browse NGOs'}</a></div> : <>
        {memberModalOpen && <div className="modal-backdrop ngo-member-modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget && !memberBusy) setMemberModalOpen(false); }}><section className="registration-modal ngo-member-modal" role="dialog" aria-modal="true" aria-labelledby="ngo-member-form-title"><div className="modal-heading"><div><span className="modal-eyebrow">{name}</span><h2 id="ngo-member-form-title">{hi ? 'सदस्य बनने का फॉर्म' : 'Membership form'}</h2><p>{hi ? 'जानकारी भरें और आवेदन जमा करें।' : 'Enter your details and submit your membership request.'}</p></div><button className="icon-button" type="button" onClick={() => setMemberModalOpen(false)} aria-label={hi ? 'बंद करें' : 'Close'}><X size={20}/></button></div><form onSubmit={submitMemberRequest}><label>{hi ? 'पूरा नाम' : 'Full name'} *<input required maxLength={100} autoComplete="name" value={memberForm.name} onChange={e => setMemberForm({...memberForm,name:e.target.value})}/></label><label>{hi ? 'पिता / अभिभावक का नाम' : 'Father / guardian name'} *<input required maxLength={100} value={memberForm.fatherName} onChange={e => setMemberForm({...memberForm,fatherName:e.target.value})}/></label><label>{hi ? 'सदस्य का अपना मोबाइल नंबर (Admin का नहीं)' : 'Member’s own mobile number (not the admin number)'} *<input required type="tel" minLength={7} maxLength={20} autoComplete="tel" value={memberForm.phone} onChange={e => setMemberForm({...memberForm,phone:e.target.value})}/></label><label>{hi ? 'पूरा पता' : 'Full address'} *<textarea required maxLength={300} rows={3} value={memberForm.address} onChange={e => setMemberForm({...memberForm,address:e.target.value})}/></label><label>{hi ? 'अपनी फोटो चुनें (JPG/PNG/WebP, अधिकतम 5 MB)' : 'Your photo (JPG/PNG/WebP, max 5 MB)'} *<input required type="file" accept="image/jpeg,image/png,image/webp" onChange={async e => { const file=e.currentTarget.files?.[0]; if(!file) return; if(file.size>5*1024*1024){setMemberMessage(hi?'फोटो 5 MB से कम होनी चाहिए।':'Photo must be under 5 MB.');e.currentTarget.value='';return;} try { const data=await compressDashboardImage(file,180000); setMemberPhoto(data); setMemberMessage(''); } catch(err){setMemberMessage(err instanceof Error?err.message:(hi?'फोटो पढ़ी नहीं गई।':'Could not read photo.'));} }}/></label>{memberPhoto && <img src={memberPhoto} alt={hi?'फोटो प्रीव्यू':'Photo preview'} style={{ width:100,height:100,objectFit:'cover',borderRadius:16,border:'2px solid #a7f3d0' }}/>}<p className="ngo-aadhaar-privacy">{hi ? 'आवेदन निजी रहेगा। NGO Admin WhatsApp पर जानकारी देखकर भुगतान लेगा और फिर सदस्य ID मंज़ूर करेगा।' : 'Your application stays private. The NGO admin will review it, collect payment over WhatsApp, and approve your member ID.'}</p>{memberMessage && <p className="member-notice" role="status">{memberMessage}</p>}<button className="primary-button" type="submit" disabled={memberBusy || !firebaseConfigured}>{memberBusy ? (hi?'सेव हो रहा है…':'Saving…') : (hi?'आवेदन जमा करें और WhatsApp खोलें':'Submit application & open WhatsApp')}</button>{!authUser && <p>{hi ? 'आवेदन देने के लिए Google लॉगिन आवश्यक है।' : 'Google sign-in is required to apply.'}</p>}</form></section></div>}
        <section id="ngo-about" style={{ marginTop: 24, padding: 'clamp(22px,4vw,38px)', background: '#fff', borderRadius: 24, boxShadow: '0 14px 35px rgba(15,23,42,.08)', border: '1px solid rgba(99,102,241,.12)' }}><span className="public-kicker"><HeartHandshake size={15}/>{hi ? 'हमारे बारे में' : 'ABOUT US'}</span><h2 style={{ color: '#312e81', fontSize: 'clamp(24px,3vw,34px)', margin: '12px 0' }}>{hi ? 'हमारा उद्देश्य' : 'Our mission'}</h2><p style={{ fontSize: 17, lineHeight: 1.9, color: '#475569', whiteSpace: 'pre-wrap' }}>{mission || (hi ? 'यह संस्था समुदाय की सहायता और सामाजिक बदलाव के लिए काम करती है।' : 'This organization works to support its community and create positive social impact.')}</p></section>
        <section id="ngo-team" style={{ marginTop: 22, padding: 'clamp(22px,4vw,34px)', background: '#fff', borderRadius: 24, boxShadow: '0 14px 35px rgba(15,23,42,.08)', border: '1px solid rgba(16,185,129,.18)' }}>
          <span className="public-kicker"><Users size={15}/>{hi ? 'हमारी टीम' : 'OUR TEAM'}</span>
          <h2 style={{ color: '#065f46', fontSize: 'clamp(24px,3vw,34px)', margin: '12px 0 8px' }}>{hi ? 'इस NGO में काम करने वाले लोग' : 'People working with this NGO'}</h2>
          <p style={{ color: '#64748b', marginTop: 0 }}>{hi ? 'टीम के सदस्य, उनका पद और कार्यक्षेत्र।' : 'Meet the team, their roles and the areas they serve.'}</p>
          {team.length ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,230px),1fr))', gap: 16, marginTop: 20 }}>
            {team.map(person => {
              const canManageTeam = Boolean(authUser && ngo && (authUser.uid === ngo.ownerUid || isSuperAdmin(authUser)));
              const editTeamMember = async () => {
                const nextName = window.prompt(hi ? 'सदस्य का नाम बदलें:' : 'Edit member name:', String(person.name || ''));
                if (nextName === null) return;
                const nextDesignation = window.prompt(hi ? 'पद बदलें:' : 'Edit designation:', String(person.designation || person.position || 'सदस्य'));
                if (nextDesignation === null) return;
                const nextLocation = window.prompt(hi ? 'कार्य क्षेत्र / स्थान बदलें:' : 'Edit work area / location:', String(person.location || person.workArea || ''));
                if (nextLocation === null) return;
                if (!nextName.trim()) { window.alert(hi ? 'नाम खाली नहीं हो सकता।' : 'Name cannot be empty.'); return; }
                try {
                  await updateDoc(doc(db, 'ngoMembers', person.id), {
                    name: nextName.trim(), designation: nextDesignation.trim(),
                    location: nextLocation.trim(), updatedAt: serverTimestamp()
                  });
                  window.alert(hi ? 'टीम सदस्य की जानकारी अपडेट हो गई।' : 'Team member updated.');
                } catch (error) {
                  window.alert(error instanceof Error ? error.message : (hi ? 'अपडेट नहीं हुआ। अनुमति जाँचें।' : 'Update failed. Check permissions.'));
                }
              };
              const deleteTeamMember = async () => {
                if (!window.confirm(hi ? 'क्या इस सदस्य को NGO की सार्वजनिक टीम सूची से हटाना है? यह रिकॉर्ड स्थायी रूप से हट जाएगा।' : 'Remove this member from the public NGO team? This permanently deletes the record.')) return;
                try {
                  await deleteDoc(doc(db, 'ngoMembers', person.id));
                  window.alert(hi ? 'टीम सदस्य हटा दिया गया।' : 'Team member deleted.');
                } catch (error) {
                  window.alert(error instanceof Error ? error.message : (hi ? 'डिलीट नहीं हुआ। अनुमति जाँचें।' : 'Delete failed. Check permissions.'));
                }
              };
              return <article key={person.id} style={{ borderRadius: 18, padding: 18, background: 'linear-gradient(145deg,#ecfdf5,#eff6ff)', border: '1px solid #bbf7d0', boxShadow: '0 8px 20px rgba(16,185,129,.09)' }}>
                <div style={{ width: 54, height: 54, borderRadius: 17, display: 'grid', placeItems: 'center', color: '#fff', fontSize: 20, fontWeight: 900, background: 'linear-gradient(135deg,#059669,#4f46e5)', marginBottom: 12 }}>{person.photoData ? <img src={String(person.photoData)} alt={String(person.name || 'Team member')} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }} onError={e => { e.currentTarget.style.display = 'none'; }}/> : String(person.name || 'T').trim().slice(0,1).toUpperCase()}</div>
                <h3 style={{ margin: '0 0 6px', color: '#0f172a', fontSize: 19 }}>{String(person.name || (hi ? 'टीम सदस्य' : 'Team member'))}</h3>
                <p style={{ margin: '0 0 7px', color: '#4338ca', fontWeight: 800 }}>{String(person.designation || person.position || (String(person.role || '').toUpperCase() === 'VOLUNTEER' ? (hi ? 'स्वयंसेवक' : 'Volunteer') : (hi ? 'सदस्य' : 'Member')))}</p>
                {(person.location || person.workArea) && <p style={{ margin: 0, color: '#475569', display: 'flex', alignItems: 'flex-start', gap: 7 }}><MapPin size={16} style={{ flexShrink: 0, marginTop: 3 }}/>{String(person.location || person.workArea)}</p>}
                {canManageTeam && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14, paddingTop: 12, borderTop: '1px solid #d1fae5' }}>
                  <button type="button" onClick={() => void editTeamMember()} style={{ flex: '1 1 90px', border: '1px solid #a5b4fc', borderRadius: 10, padding: '9px 12px', background: '#eef2ff', color: '#3730a3', fontWeight: 800, cursor: 'pointer' }}>✏️ {hi ? 'Edit करें' : 'Edit'}</button>
                  <button type="button" onClick={() => void deleteTeamMember()} style={{ flex: '1 1 90px', border: '1px solid #fecaca', borderRadius: 10, padding: '9px 12px', background: '#fff1f2', color: '#b91c1c', fontWeight: 800, cursor: 'pointer' }}>🗑️ {hi ? 'Delete करें' : 'Delete'}</button>
                </div>}
              </article>;
            })}
          </div> : <div style={{ marginTop: 16, borderRadius: 16, padding: 20, background: '#f8fafc', color: '#64748b', textAlign: 'center' }}>{hi ? 'NGO Admin ने अभी टीम की जानकारी नहीं जोड़ी है।' : 'The NGO admin has not added team information yet.'}</div>}
        </section>
        <section id="ngo-events" style={{ marginTop: 22, padding: 'clamp(22px,4vw,34px)', background: '#fff', borderRadius: 24, boxShadow: '0 14px 35px rgba(15,23,42,.08)', border: '1px solid #dbeafe' }}>
          <span className="public-kicker"><CalendarDays size={15}/>{hi ? 'कार्यक्रम और इवेंट' : 'EVENTS & ACTIVITIES'}</span><h2 style={{color:'#1d4ed8',fontSize:'clamp(24px,3vw,32px)',margin:'12px 0'}}> {hi ? 'हमारे कार्यक्रम' : 'Our events'}</h2>
          {publicEvents.length ? <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,230px),1fr))',gap:14}}>{publicEvents.map(item=><article key={item.id} style={{padding:16,borderRadius:16,background:'#eff6ff',border:'1px solid #bfdbfe'}}><h3 style={{margin:'0 0 8px'}}>{String(item.title||'')}</h3><p style={{margin:'0 0 6px',color:'#475569'}}>{String(item.date||'')} {item.location ? ' · '+String(item.location):''}</p><p style={{margin:0,color:'#64748b',whiteSpace:'pre-wrap'}}>{String(item.description||'')}</p></article>)}</div> : <p style={{color:'#64748b'}}>{hi ? 'अभी कोई मंज़ूर कार्यक्रम नहीं है।' : 'No approved events yet.'}</p>}
        </section>
        <section id="ngo-reports" style={{ marginTop: 22, padding: 'clamp(22px,4vw,34px)', background: '#fff', borderRadius: 24, boxShadow: '0 14px 35px rgba(15,23,42,.08)', border: '1px solid #ddd6fe' }}>
          <span className="public-kicker"><FileText size={15}/>{hi ? 'रिपोर्ट और दस्तावेज़' : 'REPORTS & DOCUMENTS'}</span><h2 style={{color:'#4338ca',fontSize:'clamp(24px,3vw,32px)',margin:'12px 0'}}>{hi ? 'हमारी रिपोर्ट' : 'Our reports'}</h2>
          {publicDocuments.length ? <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,230px),1fr))',gap:14}}>{publicDocuments.map(item=><article key={item.id} style={{padding:16,borderRadius:16,background:'#f5f3ff',border:'1px solid #ddd6fe'}}><h3 style={{margin:'0 0 8px'}}>{String(item.title||'')}</h3><p style={{color:'#64748b'}}>{String(item.type||'REPORT')} {item.notes ? ' · '+String(item.notes):''}</p>{String(item.url||'').startsWith('https://') && <a href={String(item.url)} target="_blank" rel="noreferrer">{hi ? 'दस्तावेज़ खोलें' : 'Open document'} ↗</a>}</article>)}</div> : <p style={{color:'#64748b'}}>{hi ? 'अभी कोई मंज़ूर रिपोर्ट नहीं है।' : 'No approved reports yet.'}</p>}
        </section>
        <section id="ngo-finance" style={{ marginTop: 22, padding: 'clamp(22px,4vw,34px)', background: '#fff', borderRadius: 24, boxShadow: '0 14px 35px rgba(15,23,42,.08)', border: '1px solid #bbf7d0' }}>
          <span className="public-kicker"><HeartHandshake size={15}/>{hi ? 'मंज़ूर दान और खर्च' : 'APPROVED DONATIONS & EXPENSES'}</span><h2 style={{color:'#047857',fontSize:'clamp(24px,3vw,32px)',margin:'12px 0'}}>{hi ? 'वित्तीय पारदर्शिता' : 'Financial transparency'}</h2>
          {publicFinance.length ? <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:14}}><thead><tr><th style={{textAlign:'left',padding:10}}>{hi?'प्रकार':'Type'}</th><th style={{textAlign:'left',padding:10}}>{hi?'श्रेणी':'Category'}</th><th style={{textAlign:'left',padding:10}}>{hi?'तारीख':'Date'}</th><th style={{textAlign:'right',padding:10}}>{hi?'राशि':'Amount'}</th></tr></thead><tbody>{publicFinance.map(item=><tr key={item.id} style={{borderTop:'1px solid #e2e8f0'}}><td style={{padding:10}}>{String(item.type)==='DONATION'?(hi?'दान':'Donation'):(hi?'खर्च':'Expense')}</td><td style={{padding:10}}>{String(item.category||'')}</td><td style={{padding:10}}>{String(item.date||'')}</td><td style={{padding:10,textAlign:'right',fontWeight:800}}>₹{Number(item.amount||0).toLocaleString('en-IN')}</td></tr>)}</tbody></table></div> : <p style={{color:'#64748b'}}>{hi ? 'अभी कोई मंज़ूर वित्तीय रिकॉर्ड नहीं है।' : 'No approved financial records yet.'}</p>}
        </section>
        <section style={{ marginTop: 22, padding: 24, textAlign: 'center', borderRadius: 24, background: 'linear-gradient(135deg,#fff,#f5f3ff)', border: '1px solid #ddd6fe' }}><h2 style={{ color: '#4338ca', marginTop: 0 }}>{hi ? 'बेहतर बदलाव के लिए साथ आएँ' : 'Join us for better impact'}</h2><p style={{ color: '#64748b' }}>{hi ? 'इस NGO की जानकारी अपने परिवार और समुदाय के साथ साझा करें।' : 'Share this organization with your family and community.'}</p><button className="primary-button" onClick={() => { void navigator.clipboard?.writeText(window.location.href).then(() => window.alert(hi ? 'NGO साइट का लिंक कॉपी हो गया।' : 'NGO website link copied.')).catch(() => window.prompt(hi ? 'इस लिंक को कॉपी करें:' : 'Copy this link:', window.location.href)); }}>{hi ? 'इस NGO साइट का लिंक साझा करें' : 'Share this NGO website'} <ArrowUpRight size={17}/></button></section>
      </>}
      <footer className="ngo-directory-footer">© 2026 All NGO Connect</footer>
    </main>
  </div>;
}


function PublicOfficialDirectory({ language, setLanguage }: { language: Language; setLanguage: (language: Language) => void }) {
  const hi = language === 'hi';

  return <div className="public-site ngo-directory-site">
    <header className="public-header">
      <a className="public-brand" href="/" aria-label="All NGO Connect home"><span className="brand-mark"><Leaf size={23}/></span><span className="brand-name-stack"><span className="brand-name-banner"><span>All NGO</span><span>Connect</span></span><small>{hi ? 'मजबूत समुदाय। बेहतर बदलाव।' : 'Stronger communities. Better impact.'}</small></span></a>
      <nav className="public-nav" aria-label={hi ? "मुख्य लिंक" : "Main links"}><a href="/ngo-list">{hi ? "अपना NGO" : "Your NGO"}</a><a href="/official-ngo-list">{hi ? "NGO सूची" : "NGO List"}</a></nav>
      <div className="public-actions">
        <button className="language-button" onClick={() => setLanguage(hi ? 'en' : 'hi')}>{hi ? 'English' : 'हिन्दी'}</button>
        <a className="outline-button" href="/">{hi ? 'होम पेज' : 'Home page'}</a>
        <a className="primary-button" href="/?register=1">{hi ? 'अपना NGO रजिस्टर करें' : 'Register your NGO'} <ArrowUpRight size={17}/></a>
      </div>
    </header>
    <main className="ngo-directory-main">
      <a className="directory-back-link" href="/"><ArrowLeft size={17}/>{hi ? 'मुख्य पेज पर वापस जाएँ' : 'Back to home'}</a>
      <section className="ngo-directory-heading">
        <span className="public-kicker"><HeartHandshake size={15}/>{hi ? 'आधिकारिक संस्था निर्देशिका' : 'OFFICIAL ORGANISATION DIRECTORY'}</span>
        <h1>{hi ? 'पंजीकृत NGO की सूची' : 'Registered NGO Directory'}</h1>
        <p>{hi ? 'राज्य, जिला और संस्था के नाम से आधिकारिक सूची में खोजें। यह सूची National Trust की वेबसाइट से खुलती है।' : 'Search the official directory by state, district or organisation name. The records are provided by the National Trust website.'}</p>
      </section>
      <section className="ngo-directory-panel official-directory-panel">
        <div className="official-directory-info">
          <span className="official-directory-icon"><Building2 size={30}/></span>
          <div>
            <h2>{hi ? 'National Trust — पंजीकृत संस्थाएँ' : 'National Trust — Registered Organisations'}</h2>
            <p>{hi ? 'यह सरकारी स्रोत की सूची है। नवीनतम रिकॉर्ड और खोज के लिए आधिकारिक वेबसाइट खोलें।' : 'This is the official source. Open its website for current records and search filters.'}</p>
          </div>
        </div>
        <a className="primary-button official-directory-button" href="https://thenationaltrust.in/content/registered_organization.php" target="_blank" rel="noopener noreferrer">{hi ? 'आधिकारिक NGO सूची खोलें' : 'Open official NGO directory'} <ArrowUpRight size={18}/></a>
        <p className="official-directory-note">{hi ? 'नोट: इस पेज पर All NGO Connect में रजिस्टर किए गए NGO कार्ड नहीं दिखाए जाते। सरकारी रिकॉर्ड सीधे आधिकारिक वेबसाइट पर देखे जा सकते हैं।' : 'Note: NGO cards registered on All NGO Connect are not shown on this page. Government records can be viewed directly on the official website.'}</p>
      </section>
      <footer className="ngo-directory-footer">© 2026 All NGO Connect · {hi ? 'बेहतर बदलाव के लिए साथ आएँ।' : 'Together for better impact.'}</footer>
    </main>
  </div>;
}


function PublicNgoList({ language, setLanguage }: { language: Language; setLanguage: (language: Language) => void }) {
  const hi = language === 'hi';
  const [ngos, setNgos] = useState<Array<{id:string; name:string; type:string; state:string; district:string; mission:string; imageData:string; status:string}>>([]);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    const activeStatuses = ['LIVE','ACTIVE','APPROVED','Live','Active','Approved','live','active','approved'];
    const unsubscribe = onSnapshot(firestoreQuery(collection(db, 'ngos'), where('status', 'in', activeStatuses)), snapshot => {
      const rows = snapshot.docs.map(item => {
        const data = item.data();
        return { id:item.id, name:String(data.name || data.ngoName || 'NGO'), type:String(data.type || data.category || 'Social organization'), state:String(data.state || ''), district:String(data.district || data.city || data.location || ''), mission:String(data.mission || data.description || ''), imageData:String(data.imageData || data.logoData || data.logo || ''), status:String(data.status || '') };
      }).sort((a,b) => a.name.localeCompare(b.name));
      setNgos(rows); setLoading(false); setLoadError('');
    }, error => { setLoading(false); setLoadError(error.message); setNgos([]); });
    return unsubscribe;
  }, []);
  const filtered = ngos.filter(ngo => [ngo.name,ngo.type,ngo.state,ngo.district,ngo.mission].join(' ').toLowerCase().includes(searchText.trim().toLowerCase()));
  return <div className="public-site ngo-directory-site">
    <header className="public-header">
      <a className="public-brand" href="/" aria-label="All NGO Connect home"><span className="brand-mark"><Leaf size={23}/></span><span className="brand-name-stack"><span className="brand-name-banner"><span>All NGO</span><span>Connect</span></span><small>{hi ? 'मजबूत समुदाय। बेहतर बदलाव।' : 'Stronger communities. Better impact.'}</small></span></a>
      <nav className="public-nav" aria-label={hi ? "मुख्य लिंक" : "Main links"}><a href="/ngo-list">{hi ? "अपना NGO" : "Your NGO"}</a><a href="/official-ngo-list">{hi ? "NGO सूची" : "NGO List"}</a></nav>
      <div className="public-actions">
        <button className="language-button" onClick={() => setLanguage(hi ? 'en' : 'hi')}>{hi ? 'English' : 'हिन्दी'}</button>
        <a className="outline-button" href="/">{hi ? 'होम पेज' : 'Home page'}</a>
        <a className="primary-button" href="/official-ngo-list">{hi ? 'NGO सूची' : 'Official NGO List'} <ArrowUpRight size={17}/></a>
      </div>
    </header>
    <main className="ngo-directory-main">
      <a className="directory-back-link" href="/"><ArrowLeft size={17}/>{hi ? 'मुख्य पेज पर वापस जाएँ' : 'Back to home'}</a>
      <section className="ngo-directory-heading">
        <span className="public-kicker"><HeartHandshake size={15}/>{hi ? 'ALL NGO CONNECT · सार्वजनिक सूची' : 'ALL NGO CONNECT · PUBLIC DIRECTORY'}</span>
        <h1>{hi ? 'हमसे जुड़े NGO की सूची' : 'NGOs Connected to All NGO Connect'}</h1>
        <p>{hi ? 'यहाँ All NGO Connect पर स्वीकृत और सक्रिय NGO की जानकारी मिलेगी। नाम, राज्य या जिले से खोजें।' : 'Browse approved and active organizations registered with All NGO Connect. Search by name, state or district.'}</p>
      </section>
      <section className="ngo-directory-panel">
        <label className="ngo-directory-search"><Search size={19}/><input value={searchText} onChange={e => setSearchText(e.target.value)} placeholder={hi ? 'NGO का नाम, राज्य या जिला खोजें…' : 'Search NGO name, state or district…'} /></label>
        <div className="ngo-directory-count">{filtered.length} {hi ? 'NGO मिलीं' : 'NGOs found'}</div>
        {loading ? <div className="ngo-directory-empty"><span className="directory-loader"/><p>{hi ? 'NGO सूची लोड हो रही है…' : 'Loading NGO directory…'}</p></div> :
          loadError ? <div className="ngo-directory-empty"><Building2 size={30}/><p>{hi ? 'NGO सूची लोड नहीं हो सकी। कृपया बाद में कोशिश करें।' : 'Could not load the NGO directory. Please try again later.'}</p></div> :
          filtered.length ? <div className="ngo-directory-grid">{filtered.map(ngo => <a className="ngo-directory-card" href={`/ngo/${encodeURIComponent(ngo.id)}`} key={ngo.id}>
            <div className="ngo-directory-card-top">{ngo.imageData ? <img src={ngo.imageData} alt="" loading="lazy"/> : <span className="ngo-directory-card-placeholder"><Building2 size={30}/></span>}<span className="ngo-directory-status">{hi ? 'सक्रिय' : 'Active'}</span></div>
            <div className="ngo-directory-card-body"><h2>{ngo.name}</h2><p className="ngo-directory-card-type">{ngo.type}</p><p className="ngo-directory-location"><MapPin size={15}/>{[ngo.district,ngo.state].filter(Boolean).join(', ') || (hi ? 'स्थान उपलब्ध नहीं' : 'Location not provided')}</p>{ngo.mission && <p className="ngo-directory-card-mission">{ngo.mission}</p>}<span className="ngo-directory-card-link">{hi ? 'NGO प्रोफ़ाइल देखें' : 'View NGO profile'} <ArrowUpRight size={16}/></span></div>
          </a>)}</div> : <div className="ngo-directory-empty"><Building2 size={30}/><strong>{hi ? 'अभी कोई सक्रिय NGO नहीं मिला' : 'No active NGOs found yet'}</strong><p>{hi ? 'स्वीकृत NGO यहाँ अपने-आप दिखाई देंगे।' : 'Approved NGOs will appear here automatically.'}</p><a className="primary-button" href="/?register=1">{hi ? 'अपना NGO रजिस्टर करें' : 'Register your NGO'}</a></div>}
      </section>
      <footer className="ngo-directory-footer">© 2026 All NGO Connect · {hi ? 'बेहतर बदलाव के लिए साथ आएँ।' : 'Together for better impact.'}</footer>
    </main>
  </div>;
}

const LEGACY_CSR_HOMEPAGE_POST_EN = `🌟 **NGOs and CSR: How can organizations access funding for social work?** 🇮🇳

Across India, many NGOs work in education, healthcare, women’s empowerment, support for people in need, environmental protection and rural development. One of the biggest challenges for many organizations is arranging funds for their social initiatives.

Here are some important points about NGOs and CSR.

### 🤝 What is an NGO?
NGO stands for Non-Governmental Organization. It is a non-governmental organization that works for social, educational, healthcare, environmental or other public-welfare purposes.

### 🏢 What is CSR?
CSR stands for **Corporate Social Responsibility**. Under applicable laws and rules, eligible companies contribute to activities that support social development.

### 💰 What kinds of work may receive CSR funding?
✅ Education for children from low-income and underserved communities
✅ Health camps and medical assistance
✅ Women’s empowerment and skills training
✅ Rural development and sanitation
✅ Environmental protection
✅ Support for persons with disabilities and communities in need

### 📋 How should an NGO prepare to seek CSR funding?
🔹 Keep the organization’s registration and legal documents organized.
🔹 Prepare a clear description of the organization’s objectives and work.
🔹 Maintain project proposals, budgets and beneficiary information.
🔹 Keep transparent income and expenditure records and required audit documents.
🔹 Check applicable eligibility and registration requirements such as CSR-1, 12A and 80G.
🔹 Contact companies’ CSR departments and submit a proposal for the project.

**Please note:** CSR funding is not automatically available to every NGO. Decisions depend on eligibility, the organization’s legal status, applicable rules and the company’s priorities.

🌐 **All NGO Connect — an initiative to connect NGOs and encourage positive social change.**

Share your organization’s information, connect with other organizations and learn about opportunities to support community work.

🔗 Website: https://ngo-connect-jet.vercel.app/

❤️ *Stronger communities. Better impact.*

#NGO #CSR #CSRFunding #NGOIndia #SocialWork #NGOConnect #CommunityService #Education #Healthcare #RuralDevelopment`;

function getHomepagePostText(post: { text: string; textEn?: string }, hi: boolean) {
  if (hi) return post.text;
  if (post.textEn?.trim()) return post.textEn;
  if (post.text.trim().startsWith('🌟 **NGO और CSR क्या है?')) return LEGACY_CSR_HOMEPAGE_POST_EN;
  return 'This post is currently available in Hindi only.';
}

function PublicHome({ language, setLanguage, authUser, onLogin, onLogout, authError }: PublicHomeProps) {
  const hi = language === 'hi';
  const [homepagePosts, setHomepagePosts] = useState<Array<{ id: string; text: string; textEn?: string; imageData?: string; createdAt?: any }>>([]);
  useEffect(() => {
    const unsubscribe = onSnapshot(firestoreQuery(collection(db, 'homepagePosts')), snapshot => {
      const posts = snapshot.docs.map(item => ({ id: item.id, text: String(item.data().text || ''), textEn: String(item.data().textEn || ''), imageData: String(item.data().imageData || ''), createdAt: item.data().createdAt }));
      posts.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setHomepagePosts(posts);
    }, () => setHomepagePosts([]));
    return unsubscribe;
  }, []);
  const [mainHeaderSlideIndex, setMainHeaderSlideIndex] = useState(0);
  const mainHeaderSlides = [
    'https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?auto=format&fit=crop&w=1600&q=75',
    'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1600&q=75',
    'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=1600&q=75'
  ];
  useEffect(() => {
    const timer = window.setInterval(() => setMainHeaderSlideIndex(index => (index + 1) % mainHeaderSlides.length), 5000);
    return () => window.clearInterval(timer);
  }, []);
  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null);
  const [appInstalled, setAppInstalled] = useState(false);
  useEffect(() => {
    const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
    // Do not persist an "installed" flag: browsers keep localStorage after uninstall,
    // which would incorrectly hide this button when the user returns to the website.
    setAppInstalled(isStandalone());
    const onBeforeInstall = (event: Event) => { event.preventDefault(); setInstallPromptEvent(event); };
    const onInstalled = () => {
      setAppInstalled(true);
      setInstallPromptEvent(null);
    };
    const onDisplayModeChange = () => setAppInstalled(isStandalone());
    const displayMode = window.matchMedia('(display-mode: standalone)');
    displayMode.addEventListener?.('change', onDisplayModeChange);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      displayMode.removeEventListener?.('change', onDisplayModeChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);
  const handleInstallApp = async () => {
    if (installPromptEvent) {
      try {
        await installPromptEvent.prompt();
        const choice = await installPromptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          setInstallPromptEvent(null);
          setAppInstalled(true);
        }
      } catch (error) {
        window.alert(hi ? 'ऐप इंस्टॉल करने के लिए Chrome मेनू (⋮) खोलकर “Install app” चुनें। यदि विकल्प नहीं दिखता, पेज को रिफ्रेश करके दोबारा कोशिश करें।' : 'To install, open Chrome’s ⋮ menu and choose “Install app”. If unavailable, refresh the page and try again.');
      }
      return;
    }
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
    if (isStandalone) {
      setAppInstalled(true);
      return;
    }
    window.alert(hi ? 'इंस्टॉल विकल्प तैयार हो रहा है। पेज को एक बार रिफ्रेश करें। फिर भी विकल्प न आए तो Chrome के ⋮ मेनू में “Install app” चुनें।' : 'The install option is still preparing. Refresh this page once. If it still does not appear, choose “Install app” from Chrome’s ⋮ menu.');
  };
  const [showPublicRegistration, setShowPublicRegistration] = useState(false);
  const [publicForm, setPublicForm] = useState({ name: '', contact: '', phone: '', state: '', district: '', mission: '', planId: '', paymentReference: '', paymentProofData: '', imageData: '' });
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [hasPendingRegistration, setHasPendingRegistration] = useState(false);
  const [hasOwnedNgo, setHasOwnedNgo] = useState(false);
  const registrationAlreadySubmitted = hasPendingRegistration || hasOwnedNgo;
  useEffect(() => {
    if (!authUser || !firebaseConfigured) {
      setHasPendingRegistration(false);
      setHasOwnedNgo(false);
      return;
    }
    // A deleted NGO must not be blocked by its old ACTIVE registration record.
    // Pending applications block duplicates; an existing NGO also blocks duplicates.
    const unsubscribeRegistration = onSnapshot(
      firestoreQuery(collection(db, 'ngoRegistrations'), where('ownerUid', '==', authUser.uid)),
      snapshot => {
        const pending = snapshot.docs.some(item => {
          const status = String(item.data().status || '').toUpperCase();
          return ['PENDING_PAYMENT', 'PENDING', 'SUBMITTED_FOR_REVIEW'].includes(status);
        });
        setHasPendingRegistration(pending);
      },
      () => setHasPendingRegistration(false)
    );
    const unsubscribeOwnedNgos = onSnapshot(
      firestoreQuery(collection(db, 'ngos'), where('ownerUid', '==', authUser.uid)),
      snapshot => {
        const exists = !snapshot.empty;
        setHasOwnedNgo(exists);
      },
      () => setHasOwnedNgo(false)
    );
    return () => {
      unsubscribeRegistration();
      unsubscribeOwnedNgos();
    };
  }, [authUser]);
  useEffect(() => { if (new URLSearchParams(window.location.search).get('register') === '1') setShowPublicRegistration(true); }, []);
  const [registrationBusy, setRegistrationBusy] = useState(false);
  const [registrationMessage, setRegistrationMessage] = useState('');
  const [registrationSuccessMessage, setRegistrationSuccessMessage] = useState('');
  const [paymentQrImage, setPaymentQrImage] = useState('');
  const submitPublicRegistration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!authUser || !authUser.email) { onLogin(); return; }
    if (!firebaseConfigured) { setRegistrationMessage(hi ? 'Firebase सेटअप उपलब्ध नहीं है।' : 'Firebase is not configured.'); return; }
    setRegistrationBusy(true);
    setRegistrationMessage('');
    try {
      await addDoc(collection(db, 'ngoRegistrations'), {
        name: publicForm.name.trim(), contactName: publicForm.contact.trim(),
        email: authUser.email, phone: publicForm.phone.trim(), state: publicForm.state, district: publicForm.district.trim(),
        mission: publicForm.mission.trim(), imageData: publicForm.imageData, paymentProofData: publicForm.paymentProofData, planId: publicForm.planId,
        subscriptionPlan: subscriptionPlans.find(p => p.id === publicForm.planId)?.name || '',
        planPrice: subscriptionPlans.find(p => p.id === publicForm.planId)?.price || 0,
        planDurationDays: subscriptionPlans.find(p => p.id === publicForm.planId)?.durationDays || 0,
        paymentReference: publicForm.paymentReference.trim(),
        status: 'PENDING_PAYMENT',
        paymentStatus: publicForm.paymentReference.trim() ? 'SUBMITTED_FOR_REVIEW' : 'NOT_SUBMITTED',
        ownerUid: authUser.uid, createdAt: serverTimestamp(),
      });
      const successMessage = hi ? 'रजिस्ट्रेशन जमा हो गया। भुगतान/UTR की जाँच और एडमिन की मंज़ूरी के बाद ही NGO सक्रिय होगा।' : 'Registration submitted. The NGO will activate only after payment verification and admin approval.';
      setRegistrationMessage(successMessage);
      setRegistrationSuccessMessage(successMessage);
      setPublicForm({ name: '', contact: '', phone: '', state: '', district: '', mission: '', planId: subscriptionPlans.find(p => p.active)?.id || '', paymentReference: '', paymentProofData: '', imageData: '' });
      setShowPublicRegistration(false);
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete('register');
      window.history.replaceState({}, '', nextUrl.pathname + nextUrl.search + nextUrl.hash);
    } catch (error) {
      setRegistrationMessage(error instanceof Error ? error.message : (hi ? 'रजिस्ट्रेशन सेव नहीं हुआ। Firebase नियम जाँचें।' : 'Could not save registration. Check Firebase rules.'));
    } finally { setRegistrationBusy(false); }
  };
  useEffect(() => {
    let active = true;
    // Keep the public registration dropdown synced whenever the admin adds,
    // edits, activates, or deactivates a plan.
    const unsubscribePlans = onSnapshot(
      firestoreQuery(collection(db, 'subscriptionPlans'), where('active', '==', true)),
      snapshot => {
        if (!active) return;
        const plans = snapshot.docs
          .map(item => {
            const data = item.data();
            return {
              id: item.id,
              name: String(data.name || data.planName || '').trim(),
              price: Number(data.price ?? data.fee ?? data.amount) || 0,
              durationDays: Number(data.durationDays ?? data.validityDays ?? data.duration) || 0,
              description: String(data.description || ''),
              active: data.active === true,
            };
          })
          .filter(plan => plan.active && plan.name);
        setSubscriptionPlans(plans);
        setPublicForm(current => ({
          ...current,
          planId: plans.some(plan => plan.id === current.planId) ? current.planId : (plans[0]?.id || ''),
        }));
        if (plans.length === 0) {
          setRegistrationMessage(hi ? 'अभी कोई सक्रिय प्लान नहीं मिला। एडमिन पैनल में प्लान सक्रिय करें।' : 'No active plans found. Activate a plan in the admin panel.');
        } else {
          setRegistrationMessage(current => current.startsWith('अभी कोई सक्रिय प्लान') || current.startsWith('No active plans') || current.startsWith('प्लान लोड नहीं हुए') || current.startsWith('Could not load plans') ? '' : current);
        }
      },
      error => {
        if (!active) return;
        setSubscriptionPlans([]);
        setRegistrationMessage(error instanceof Error
          ? (hi ? 'प्लान लोड नहीं हुए: ' + error.message : 'Could not load plans: ' + error.message)
          : (hi ? 'प्लान लोड नहीं हुए। Firebase Rules जाँचें।' : 'Could not load plans. Check Firebase rules.'));
      }
    );
    const unsubscribePayment = onSnapshot(doc(db, 'publicSettings', 'payment'), snapshot => {
      if (active && snapshot.exists() && typeof snapshot.data().qrImage === 'string') setPaymentQrImage(snapshot.data().qrImage as string);
      else if (active) setPaymentQrImage('');
    }, () => { if (active) setPaymentQrImage(''); });
    return () => { active = false; unsubscribePlans(); unsubscribePayment(); };
  }, [hi]);
  return <div className="public-site">
    {registrationSuccessMessage && !showPublicRegistration && <div role="status" className="public-auth-error" style={{ maxWidth: 900, margin: '12px auto', padding: '12px 18px' }}>{registrationSuccessMessage}</div>}
    <header className="public-header main-site-header" style={{ position: "relative", overflow: "hidden", isolation: "isolate" }}><img className="main-header-slider-image" src={mainHeaderSlides[mainHeaderSlideIndex]} alt="" aria-hidden="true" />
      <a className="public-brand" href="/" aria-label="All NGO Connect home"><span className="brand-mark"><Leaf size={23}/></span><span className="brand-name-stack"><span className="brand-name-banner"><span>All NGO</span><span>Connect</span></span><small>{hi ? 'मजबूत समुदाय। बेहतर बदलाव।' : 'Stronger communities. Better impact.'}</small></span></a>
      <nav className="public-nav" aria-label={hi ? "मुख्य लिंक" : "Main links"}><a href="/ngo-list">{hi ? "अपना NGO" : "Your NGO"}</a><a href="/official-ngo-list">{hi ? "NGO सूची" : "NGO List"}</a></nav>
      <div className="public-actions"><button className="language-button" onClick={() => setLanguage(hi ? 'en' : 'hi')}>{hi ? 'English' : 'हिन्दी'}</button><a className="outline-button" href="/csr-register">{hi ? 'CSR के लिए रजिस्टर करें' : 'Register for CSR'}</a>{!registrationAlreadySubmitted && <button className="outline-button" onClick={() => { setRegistrationMessage(''); setShowPublicRegistration(true); }}>Register</button>}{authUser ? <div className="public-user"><button className="outline-button" onClick={onLogout}>{hi ? 'लॉगआउट' : 'Sign out'}</button></div> : <button className="primary-button" onClick={onLogin} disabled={!firebaseConfigured}><Globe2 size={17}/>Login</button>}</div>
    </header>
    <main>
      <section className="homepage-posts">
        {homepagePosts.map(post => <article className="homepage-post-card" key={post.id}>
          {post.imageData && <img className="homepage-post-image" src={post.imageData} alt="" loading="lazy" />}
          <div className="homepage-post-text">{getHomepagePostText(post, hi)}</div>
        </article>)}
      </section>
      <section aria-labelledby="platform-intro-title" style={{ maxWidth: 1180, margin: '28px auto', padding: 'clamp(18px,3vw,32px)', boxSizing: 'border-box', width: 'calc(100% - 28px)', borderRadius: 22, background: 'linear-gradient(135deg,#f0f9ff,#f0fdf4)', border: '1px solid #bfdbfe', boxShadow: '0 12px 30px rgba(30,64,175,.08)' }}>
        <span className="public-kicker"><HeartHandshake size={16}/> {hi ? 'समुदाय के साथ बदलाव' : 'Community impact'}</span>
        <h1 id="platform-intro-title" style={{ margin: '10px 0', color: '#1e3a8a', fontSize: 'clamp(25px,4vw,36px)', lineHeight: 1.2 }}>{hi ? 'All NGO Connect क्या है?' : 'What is All NGO Connect?'}</h1>
        <p style={{ color: '#334155', lineHeight: 1.8, maxWidth: 900, margin: '0 0 20px' }}>{hi ? 'All NGO Connect एक डिजिटल मंच है जहाँ सामाजिक संस्थाएँ अपनी सार्वजनिक जानकारी साझा कर सकती हैं और समुदाय के लोग संस्थाओं के उद्देश्य, गतिविधियों तथा टीम के बारे में जान सकते हैं। इसका उद्देश्य NGO की जानकारी को आसानी से खोजने योग्य बनाना और सामाजिक कार्यों के समन्वय में मदद करना है।' : 'All NGO Connect is a digital platform where community organizations can share public information and people can learn about their missions, activities, and teams. Its goal is to make NGO information easier to discover and support coordination around community work.'}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
          <article style={{ background: '#fff', borderRadius: 16, padding: 18, border: '1px solid #dbeafe' }}><h2 style={{ margin: '0 0 8px', color: '#166534', fontSize: 19 }}>{hi ? 'NGO की जानकारी खोजें' : 'Discover organizations'}</h2><p style={{ margin: 0, color: '#475569', lineHeight: 1.7 }}>{hi ? 'नाम, राज्य और जिले के आधार पर सार्वजनिक NGO सूची देखें। किसी संस्था से जुड़ने से पहले उसकी जानकारी स्वयं सत्यापित करें।' : 'Browse the public NGO directory by organization, state, and district. Verify an organization’s details independently before engaging with it.'}</p><a href="/ngo-list" style={{ display: 'inline-block', marginTop: 12, fontWeight: 700 }}>{hi ? 'NGO सूची देखें →' : 'Explore NGO directory →'}</a></article>
          <article style={{ background: '#fff', borderRadius: 16, padding: 18, border: '1px solid #dbeafe' }}><h2 style={{ margin: '0 0 8px', color: '#166534', fontSize: 19 }}>{hi ? 'संस्थाओं को व्यवस्थित करें' : 'Organize NGO work'}</h2><p style={{ margin: 0, color: '#475569', lineHeight: 1.7 }}>{hi ? 'उपलब्ध सुविधाओं के अनुसार संस्था अपनी टीम, सदस्य, कार्यक्रम, दस्तावेज़ और वित्तीय रिकॉर्ड व्यवस्थित कर सकती है।' : 'Depending on available features and permissions, organizations can organize team details, members, events, documents, and financial records.'}</p><a href="/services" style={{ display: 'inline-block', marginTop: 12, fontWeight: 700 }}>{hi ? 'सेवाएँ जानें →' : 'Learn about services →'}</a></article>
          <article style={{ background: '#fff', borderRadius: 16, padding: 18, border: '1px solid #dbeafe' }}><h2 style={{ margin: '0 0 8px', color: '#166534', fontSize: 19 }}>{hi ? 'रजिस्ट्रेशन और समीक्षा' : 'Registration and review'}</h2><p style={{ margin: 0, color: '#475569', lineHeight: 1.7 }}>{hi ? 'NGO रजिस्ट्रेशन की जानकारी समीक्षा के लिए भेजी जाती है। सबमिशन से अपने-आप सरकारी मान्यता या सक्रिय स्थिति नहीं मिलती।' : 'NGO registration details are submitted for review. Submission does not automatically confer government recognition or an active status.'}</p><a href="/about" style={{ display: 'inline-block', marginTop: 12, fontWeight: 700 }}>{hi ? 'हमारे बारे में →' : 'About us →'}</a></article>
        </div>
        <p style={{ margin: '18px 0 0', fontSize: 13, color: '#64748b', lineHeight: 1.6 }}>{hi ? 'ध्यान दें: All NGO Connect किसी NGO की सरकारी मान्यता, पंजीकरण या दावों का स्वतः प्रमाणपत्र नहीं है। दान देने या व्यक्तिगत जानकारी साझा करने से पहले संबंधित संस्था की जाँच करें।' : 'Note: A listing on All NGO Connect is not proof of government recognition, registration, or claims made by an NGO. Verify an organization before donating or sharing personal information.'}</p>
      </section>
      {showPublicRegistration && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget && !registrationBusy) setShowPublicRegistration(false); }}><section className="registration-modal" role="dialog" aria-modal="true" aria-labelledby="public-registration-title"><div className="modal-heading"><div><span className="modal-eyebrow">ALL NGO CONNECT</span><h2 id="public-registration-title">{hi ? 'NGO रजिस्ट्रेशन' : 'NGO registration'}</h2><p>{hi ? 'Google लॉगिन के बाद जानकारी भेजें। भुगतान सत्यापन और एडमिन मंज़ूरी तक NGO सक्रिय नहीं होगा।' : 'Sign in with Google and submit your details. Activation happens only after payment verification and admin approval.'}</p></div><button className="icon-button" onClick={() => setShowPublicRegistration(false)} aria-label={hi ? 'बंद करें' : 'Close'}><X size={20}/></button></div>{!authUser ? <div className="public-profile-gate"><p>{hi ? 'रजिस्ट्रेशन के लिए पहले Google से लॉगिन करें।' : 'Sign in with Google before registering.'}</p><button className="primary-button" onClick={onLogin} disabled={!firebaseConfigured}><Globe2 size={17}/>{hi ? 'Google से लॉगिन' : 'Sign in with Google'}</button></div> : <form onSubmit={submitPublicRegistration}><label>{hi ? 'NGO / संस्था का नाम' : 'NGO / organization name'} *<input required maxLength={120} value={publicForm.name} onChange={e => setPublicForm({...publicForm, name:e.target.value})}/></label><div className="ngo-image-upload-field" style={{ border: '2px dashed #7c3aed', borderRadius: 12, padding: 14, margin: '10px 0', background: 'rgba(124,58,237,0.06)' }}><label style={{ display: 'block', fontWeight: 700 }}>{hi ? '📷 NGO का लोगो अपलोड करें (वैकल्पिक)' : '📷 Upload NGO logo (optional)'}<input type="file" accept="image/png,image/jpeg,image/webp" aria-label={hi ? 'NGO का लोगो चुनें' : 'Choose NGO logo'} onChange={async e => { const file = e.currentTarget.files?.[0]; if (!file) return; try { const imageData = await compressDashboardImage(file, 150000); setPublicForm(current => ({ ...current, imageData })); } catch (error) { setRegistrationMessage(error instanceof Error ? error.message : (hi ? 'लोगो अपलोड नहीं हुआ।' : 'Could not upload logo.')); } }} style={{ display: 'block', width: '100%', boxSizing: 'border-box', marginTop: 10, padding: 12, border: '1px solid #c4b5fd', borderRadius: 8, background: '#fff', color: '#111827' }} /><small style={{ display: 'block', marginTop: 8 }}>{hi ? 'मोबाइल या कंप्यूटर से JPG, PNG या WebP लोगो चुनें।' : 'Choose a JPG, PNG or WebP logo from your phone or computer.'}</small>{publicForm.imageData && <img src={publicForm.imageData} alt={hi ? 'NGO लोगो का पूर्वावलोकन' : 'NGO logo preview'} style={{ display: 'block', width: 120, height: 120, objectFit: 'contain', background: '#fff', borderRadius: 12, padding: 8, marginTop: 10, boxShadow: '0 4px 14px rgba(0,0,0,.12)' }} />}</label></div><label>{hi ? 'संपर्क व्यक्ति' : 'Contact person'} *<input required maxLength={100} value={publicForm.contact} onChange={e => setPublicForm({...publicForm, contact:e.target.value})}/></label><label>{hi ? 'मोबाइल नंबर' : 'Phone number'} *<input required type="tel" maxLength={25} value={publicForm.phone} onChange={e => setPublicForm({...publicForm, phone:e.target.value})}/></label><label>{hi ? 'राज्य' : 'State'} *<select required value={publicForm.state} onChange={e => setPublicForm({...publicForm, state:e.target.value})}><option value="">{hi ? 'राज्य चुनें' : 'Select state'}</option>{INDIA_STATES_AND_UTS.map(s => <option key={s} value={s}>{s}</option>)}</select></label><label>{hi ? 'जिला' : 'District'} *<input required maxLength={100} value={publicForm.district} onChange={e => setPublicForm({...publicForm, district:e.target.value})} placeholder={hi ? 'जिले का नाम लिखें' : 'Enter district name'}/></label><label>{hi ? 'संस्था का उद्देश्य' : 'Mission / purpose'}<textarea rows={3} maxLength={1000} value={publicForm.mission} onChange={e => setPublicForm({...publicForm, mission:e.target.value})}/></label><label>{hi ? 'सब्सक्रिप्शन प्लान' : 'Subscription plan'}<select required value={publicForm.planId} onChange={e => setPublicForm({...publicForm, planId:e.target.value})}><option value="">{hi ? 'प्लान चुनें' : 'Choose a plan'}</option>{subscriptionPlans.filter(plan => plan.active).map(plan => <option key={plan.id} value={plan.id}>{plan.name} — ₹{plan.price} / {plan.durationDays} {hi ? 'दिन' : 'days'}</option>)}</select>{subscriptionPlans.length === 0 && <small>{hi ? 'अभी कोई सक्रिय प्लान उपलब्ध नहीं है। एडमिन से संपर्क करें।' : 'No active plans are available. Contact the administrator.'}</small>}</label>{paymentQrImage && <div className="payment-qr-preview"><h3>{hi ? 'UPI से भुगतान करें' : 'Pay by UPI'}</h3><img src={paymentQrImage} alt={hi ? 'All NGO Connect UPI QR कोड' : 'All NGO Connect UPI QR code'} /><p>{hi ? 'QR स्कैन करके भुगतान करें, फिर नीचे UTR नंबर भरें।' : 'Scan this QR to pay, then enter the UTR below.'}</p></div>}<label>{hi ? 'भुगतान UTR / संदर्भ नंबर (भुगतान के बाद जरूरी)' : 'Payment UTR / reference (required after payment)'}<input required minLength={4} maxLength={80} value={publicForm.paymentReference} onChange={e => setPublicForm({...publicForm, paymentReference:e.target.value})} placeholder="UTR / transaction reference"/></label><label style={{ display: 'block', border: '1px dashed #94a3b8', borderRadius: 10, padding: 12 }}>{hi ? 'भुगतान का स्क्रीनशॉट (वैकल्पिक)' : 'Payment screenshot (optional)'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e => { const file = e.currentTarget.files?.[0]; if (!file) return; try { const paymentProofData = await compressDashboardImage(file, 150000); setPublicForm(current => ({ ...current, paymentProofData })); setRegistrationMessage(''); } catch (error) { setRegistrationMessage(error instanceof Error ? error.message : (hi ? 'स्क्रीनशॉट अपलोड नहीं हुआ।' : 'Could not upload screenshot.')); } }} style={{ display: 'block', width: '100%', marginTop: 8 }} />{publicForm.paymentProofData && <><small>{hi ? 'भुगतान स्क्रीनशॉट जोड़ दिया गया है।' : 'Payment screenshot attached.'}</small><img src={publicForm.paymentProofData} alt={hi ? 'भुगतान स्क्रीनशॉट पूर्वावलोकन' : 'Payment screenshot preview'} style={{ display: 'block', maxWidth: 180, maxHeight: 180, objectFit: 'contain', marginTop: 8, borderRadius: 8 }} /></>}</label><div className="form-note"><ShieldCheck size={17}/><span>{hi ? 'UTR भेजना भुगतान का प्रमाण नहीं है। एडमिन बैंक/UPI रिकॉर्ड से सत्यापन करेगा। भुगतान निर्देश एडमिन से प्राप्त करें।' : 'A UTR is not proof by itself. Admin will verify against UPI/bank records. Obtain payment instructions from the administrator.'}</span></div>{registrationMessage && <p role="status" className="public-auth-error">{registrationMessage}</p>}<div className="modal-actions"><button type="button" className="outline-button" disabled={registrationBusy} onClick={() => setShowPublicRegistration(false)}>{hi ? 'बंद करें' : 'Close'}</button><button type="submit" className="primary-button" disabled={registrationBusy || subscriptionPlans.length === 0 || !publicForm.planId}>{registrationBusy ? (hi ? 'सेव हो रहा है…' : 'Saving…') : (hi ? 'रजिस्ट्रेशन जमा करें' : 'Submit registration')}</button></div></form>}</section></div>}
      {authError && <p className="public-auth-error">{authError}</p>}
    </main><footer className="public-footer" style={{ marginTop: 32, padding: '28px clamp(16px,4vw,48px)', background: 'linear-gradient(135deg,#eef2ff,#f0fdf4)', borderTop: '1px solid #c7d2fe' }}>
      <div style={{ maxWidth: 1180, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(145px,1fr))', gap: 18, alignItems: 'start' }}>
        <div><strong style={{ display: 'block', color: '#312e81', fontSize: 18, marginBottom: 8 }}>All NGO Connect</strong><p style={{ margin: 0, color: '#475569', lineHeight: 1.6 }}>{hi ? 'सामाजिक संस्थाओं को जोड़ने और समुदाय की मदद के लिए डिजिटल मंच।' : 'A digital platform connecting social organizations and communities.'}</p></div>
        <div><strong style={{ display: 'block', marginBottom: 10, color: '#0f172a' }}>{hi ? 'जानकारी' : 'Explore'}</strong><div style={{ display: 'grid', gap: 9 }}><a href="/about">{hi ? 'हमारे बारे में' : 'About Us'}</a><a href="/services">{hi ? 'हमारी सेवाएँ' : 'Our Services'}</a><a href="/features">{hi ? 'सुविधाएँ' : 'Features'}</a><a href="/ngo-list">{hi ? 'अपना NGO' : 'Your NGO'}</a><a href="/official-ngo-list">{hi ? 'NGO सूची' : 'Official NGO List'}</a><a href="/csr-funding-for-ngos">{hi ? 'NGO के लिए CSR फंड' : 'CSR Funding for NGOs'}</a></div></div>
        <div><strong style={{ display: 'block', marginBottom: 10, color: '#0f172a' }}>{hi ? 'नीतियाँ और सहायता' : 'Policies & Help'}</strong><div style={{ display: 'grid', gap: 9 }}><a href="/contact">{hi ? 'संपर्क करें' : 'Contact Us'}</a><a href="/privacy-policy">{hi ? 'प्राइवेसी पॉलिसी' : 'Privacy Policy'}</a><a href="/terms-of-use">{hi ? 'नियम और शर्तें' : 'Terms & Conditions'}</a><a href="/disclaimer">{hi ? 'अस्वीकरण' : 'Disclaimer'}</a></div></div>
      </div>
      <div style={{ maxWidth: 1180, margin: '22px auto 0', paddingTop: 14, borderTop: '1px solid #cbd5e1', color: '#64748b', fontSize: 13 }}>© 2026 All NGO Connect · {hi ? 'सभी अधिकार सुरक्षित।' : 'All rights reserved.'}</div>
    </footer>
    {!appInstalled && <div className="app-install-float-wrap">
      <button type="button" className="app-install-float" onClick={handleInstallApp}><span className="app-install-icon">↓</span><span>{hi ? 'ऐप इंस्टॉल करें' : 'Install App'}</span></button>
    </div>}
  </div>;
}


function PublicInfoPage({ language, setLanguage, page }: { language: Language; setLanguage: (language: Language) => void; page: 'about' | 'features' | 'contact' | 'services' | 'terms' | 'disclaimer' }) {
  const hi = language === 'hi';
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactNotice, setContactNotice] = useState('');
  const submitContactForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const subject = contactForm.subject.trim() || (hi ? 'All NGO Connect सहायता अनुरोध' : 'All NGO Connect support request');
    const body = (hi ? 'नाम: ' : 'Name: ') + contactForm.name.trim()
      + '\n' + (hi ? 'ईमेल: ' : 'Email: ') + contactForm.email.trim()
      + '\n\n' + (hi ? 'संदेश: ' : 'Message: ') + contactForm.message.trim();
    const mailto = 'mailto:ngogrant454@gmail.com?subject=' + encodeURIComponent(subject)
      + '&body=' + encodeURIComponent(body);
    setContactNotice(hi ? 'आपका ईमेल ऐप खुलना चाहिए। भेजने के लिए अपने ईमेल ऐप में Send दबाएँ।' : 'Your email app should open. Press Send in your email app to send the message.');
    window.location.href = mailto;
  };
  const data = {
    about: { title: hi ? 'हमारे बारे में' : 'About Us', intro: hi ? 'All NGO Connect सामाजिक संस्थाओं को जोड़ने और उनके काम को व्यवस्थित करने के लिए बनाया गया मंच है।' : 'All NGO Connect connects community organizations and helps organize their work.', points: hi ? ['NGO की जानकारी और उद्देश्य साझा करें।', 'सदस्यों और स्वयंसेवकों के काम को व्यवस्थित करें।', 'समाज सेवा की गतिविधियों और रिपोर्ट को एक जगह रखें।'] : ['Share your NGO profile and mission.', 'Organize members and volunteers.', 'Keep community activities and reports in one place.'] },
    features: { title: hi ? 'प्लेटफ़ॉर्म की सुविधाएँ' : 'Platform Features', intro: hi ? 'NGO के रोज़मर्रा के काम को आसान बनाने के लिए मुख्य सुविधाएँ।' : 'Key tools designed to make everyday NGO operations easier.', points: hi ? ['NGO प्रोफ़ाइल और सार्वजनिक NGO सूची।', 'सदस्य और स्वयंसेवक प्रबंधन।', 'दान और खर्च का रिकॉर्ड।', 'कार्यक्रम, दस्तावेज़, प्रमाणपत्र और रिपोर्ट।', 'सब्सक्रिप्शन और भुगतान की मैनुअल जाँच।'] : ['NGO profiles and public directory.', 'Member and volunteer management.', 'Donation and expense records.', 'Events, documents, certificates, and reports.', 'Subscriptions and manual payment review.'] },
    services: { title: hi ? 'हमारी सेवाएँ' : 'Our Services', intro: hi ? 'All NGO Connect पर NGO और सामाजिक संस्थाओं के लिए उपलब्ध डिजिटल सेवाएँ।' : 'Digital services available for NGOs and community organizations on All NGO Connect.', points: hi ? ['NGO रजिस्ट्रेशन और संस्था की सार्वजनिक प्रोफ़ाइल।', 'NGO सूची में संस्था की जानकारी देखना और खोजना।', 'सदस्य और स्वयंसेवक प्रबंधन तथा Member ID अनुरोध।', 'NGO की टीम के सदस्य, पद और कार्यस्थल की सूची।', 'दान और खर्च का रिकॉर्ड व्यवस्थित करना।', 'कार्यक्रम और सामाजिक गतिविधियों की जानकारी साझा करना।', 'रिपोर्ट, दस्तावेज़ और प्रमाणपत्र व्यवस्थित करना।', 'सब्सक्रिप्शन प्लान और भुगतान संदर्भ की एडमिन जाँच।', 'मोबाइल और कंप्यूटर पर उपयोग करने योग्य वेबसाइट।'] : ['NGO registration and public organization profiles.', 'Public NGO directory with organization search.', 'Member and volunteer management and Member ID requests.', 'Public team listing with roles and workplaces.', 'Organizing donation and expense records.', 'Sharing events and community activities.', 'Managing reports, documents, and certificates.', 'Subscription plans and admin review of payment references.', 'A website designed for use on mobile and desktop.'] },
    contact: { title: hi ? 'संपर्क करें' : 'Contact Us', intro: hi ? 'NGO रजिस्ट्रेशन, सब्सक्रिप्शन या प्लेटफ़ॉर्म से जुड़ी सहायता के लिए नीचे दिए निर्देश देखें।' : 'For NGO registration, subscriptions, or platform help, use the guidance below.', points: hi ? ['NGO रजिस्ट्रेशन के लिए “NGO रजिस्टर करें” बटन का उपयोग करें।', 'भुगतान UPI/बैंक रिकॉर्ड से मैनुअल रूप से सत्यापित होता है।', 'समस्या होने पर अपने रजिस्ट्रेशन वाले Google खाते से लॉगिन करके समस्या और रजिस्ट्रेशन विवरण तैयार रखें।'] : ['Use the “Register NGO” button to submit your registration.', 'Payments are manually verified against UPI/bank records.', 'For support, sign in with the Google account used for registration and keep the issue and registration details ready.'] },
    terms: { title: hi ? 'नियम और शर्तें' : 'Terms & Conditions', intro: hi ? 'All NGO Connect का उपयोग करके आप इन सामान्य नियमों से सहमत होते हैं।' : 'By using All NGO Connect, you agree to these general terms.', points: hi ? ['सही, अद्यतन और अधिकृत NGO जानकारी देना आपकी जिम्मेदारी है।', 'रजिस्ट्रेशन जमा करने से NGO अपने-आप सक्रिय नहीं होता; भुगतान और जानकारी की जाँच के बाद ही स्वीकृति दी जाती है।', 'गलत, भ्रामक, अवैध या दूसरों के अधिकारों का उल्लंघन करने वाली सामग्री प्रकाशित न करें।', 'सार्वजनिक प्रोफ़ाइल पर दिखाई गई जानकारी को प्रकाशित करने से पहले जाँच लें।', 'प्लेटफ़ॉर्म की सुविधाएँ सुरक्षा, रखरखाव या तकनीकी कारणों से बदल सकती हैं।', 'संदिग्ध गतिविधि या नियमों के उल्लंघन पर सामग्री या खाते की पहुँच सीमित की जा सकती है।'] : ['You are responsible for providing accurate, current, and authorized NGO information.', 'Submitting a registration does not activate an NGO automatically; approval follows review of information and payment.', 'Do not publish false, misleading, unlawful, or rights-infringing content.', 'Review information before making it public on an organization profile.', 'Features may change for security, maintenance, or technical reasons.', 'Access to content or accounts may be limited for suspected abuse or violations.'] },
    disclaimer: { title: hi ? 'अस्वीकरण' : 'Disclaimer', intro: hi ? 'All NGO Connect संस्थाओं की जानकारी साझा करने और प्रबंधन में मदद करने वाला मंच है।' : 'All NGO Connect is a platform for sharing and managing organization information.', points: hi ? ['किसी NGO की सूची में मौजूदगी अपने-आप सरकारी मान्यता, प्रमाणन या समर्थन का प्रमाण नहीं है।', 'NGO द्वारा दी गई जानकारी की स्वतंत्र पुष्टि हमेशा संभव नहीं है; महत्वपूर्ण निर्णय लेने से पहले संबंधित संस्था से जाँच करें।', 'भुगतान संदर्भ (UTR) अपने-आप भुगतान की पुष्टि नहीं है। भुगतान की पुष्टि संबंधित रिकॉर्ड से करनी चाहिए।', 'प्लेटफ़ॉर्म पर मौजूद जानकारी सामान्य सूचना के लिए है; आधिकारिक या कानूनी सलाह नहीं है।', 'बाहरी वेबसाइटों और सेवाओं की सामग्री, उपलब्धता और नीतियों के लिए उनके संचालक जिम्मेदार हैं।'] : ['Listing on this platform does not by itself prove government recognition, certification, or endorsement.', 'Information supplied by NGOs may not always be independently verified; contact the organization before making important decisions.', 'A payment reference (UTR) alone does not confirm payment. Payment should be verified against relevant records.', 'Information on this platform is general information, not official or legal advice.', 'Operators of external websites and services are responsible for their content, availability, and policies.'] }
  }[page];
  const guideContent: Record<typeof page, { heading: string; paragraphs: string[] }> = {
    about: {
      heading: hi ? 'यह मंच कैसे मदद करता है' : 'How the platform helps',
      paragraphs: hi ? [
        'कई छोटी सामाजिक संस्थाएँ सदस्यों, कार्यक्रमों, दान और रिपोर्टों का रिकॉर्ड अलग-अलग जगहों पर रखती हैं। All NGO Connect का उद्देश्य इन कामों को एक व्यवस्थित डिजिटल कार्यक्षेत्र में लाने में मदद करना है, ताकि संस्था अपने काम की जानकारी आसानी से सँभाल सके।',
        'सार्वजनिक NGO प्रोफ़ाइल संस्था को अपना उद्देश्य और समुदाय में किए जाने वाले काम का परिचय साझा करने का स्थान देती है। प्रोफ़ाइल में जानकारी देने और उसे अद्यतन रखने की जिम्मेदारी संबंधित संस्था की होती है।',
        'यह मंच सरकारी रजिस्ट्रेशन, मान्यता या वित्तीय स्थिति की स्वतंत्र गारंटी नहीं देता। किसी संस्था को दान देने या उससे जुड़ने से पहले उसके दस्तावेज़ और विवरण स्वयं सत्यापित करें।'
      ] : [
        'Small community organizations often keep member, event, donation and reporting records in separate places. All NGO Connect is intended to help bring these activities into one organized digital workspace so organizations can maintain their information more consistently.',
        'A public NGO profile gives an organization a place to describe its mission and community work. The organization remains responsible for the accuracy and freshness of the information it publishes.',
        'A listing on this platform is not a guarantee of government registration, recognition or financial standing. Verify an organization’s documents and details independently before donating or joining.'
      ]
    },
    features: {
      heading: hi ? 'सुविधाओं का उपयोग कैसे करें' : 'How to use the features',
      paragraphs: hi ? [
        'NGO सूची में उपलब्ध सार्वजनिक प्रोफ़ाइल देखकर आप संस्था का नाम, उद्देश्य और प्रकाशित गतिविधियों की जानकारी प्राप्त कर सकते हैं। खोज परिणामों में जानकारी सीमित हो सकती है; ज़रूरत पड़ने पर संस्था से सीधे पुष्टि करें।',
        'NGO Admin अपने खाते और अनुमति के अनुसार सदस्य, स्वयंसेवक, कार्यक्रम, दान-खर्च तथा दस्तावेज़ों का रिकॉर्ड व्यवस्थित कर सकता है। केवल वही जानकारी दर्ज करें जिसे संभालने का अधिकार आपके पास है।',
        'Member ID या भुगतान संदर्भ की स्थिति को मंज़ूरी मिलने से पहले अंतिम स्वीकृति न मानें। UTR नंबर अपने-आप भुगतान का प्रमाण नहीं है और सदस्य ID तभी मान्य मानी जानी चाहिए जब उसकी स्थिति की पुष्टि हो।'
      ] : [
        'Use the public NGO directory to explore organization profiles, missions and published activities. Search results may contain limited information, so contact the organization directly when you need confirmation.',
        'Depending on the permissions on their account, NGO Admins can organize member and volunteer records, programs, donation and expense entries, and document links. Only enter information you are authorized to manage.',
        'Do not treat a pending Member ID or payment reference as final approval. A UTR number alone does not prove that a payment cleared, and a membership should be considered approved only after its status is confirmed.'
      ]
    },
    services: {
      heading: hi ? 'रजिस्ट्रेशन से उपयोग तक' : 'From registration to everyday use',
      paragraphs: hi ? [
        'NGO रजिस्ट्रेशन फ़ॉर्म में संस्था की जानकारी और उपलब्ध सब्सक्रिप्शन प्लान भरें। जहाँ भुगतान की आवश्यकता हो, भुगतान संदर्भ भेजने के बाद समीक्षा की प्रतीक्षा करें। केवल फ़ॉर्म जमा करने या UTR दर्ज करने से NGO अपने-आप सक्रिय नहीं होता।',
        'भुगतान की मैनुअल समीक्षा में प्रशासक को संबंधित बैंक या UPI रिकॉर्ड से लेन-देन की पुष्टि करनी चाहिए। स्वीकृति के बाद NGO Admin अपने खाते से संस्था के उपलब्ध प्रबंधन टूल खोल सकता है।',
        'रिकॉर्ड व्यवस्थित रखने के लिए कार्यक्रमों की तारीख, खर्च की श्रेणी, दान की राशि और दस्तावेज़ों के लिंक सही रखें। सदस्य का निजी डेटा सार्वजनिक टीम सूची या NGO प्रोफ़ाइल में प्रकाशित न करें, जब तक उचित अनुमति और आवश्यकता न हो।'
      ] : [
        'Complete the NGO registration form with the organization’s details and an available subscription plan. If payment is required, submit the payment reference and wait for review. Submitting the form or entering a UTR does not activate an NGO automatically.',
        'For manual payment review, the administrator should verify the transaction against the relevant bank or UPI record. After approval, the NGO Admin can sign in to access the management tools enabled for that organization.',
        'Keep records useful by entering accurate event dates, expense categories, donation amounts and document links. Do not publish a member’s private information in a public team list or NGO profile without an appropriate basis and permission.'
      ]
    },
    contact: {
      heading: hi ? 'सहायता माँगते समय' : 'When contacting support',
      paragraphs: hi ? [
        'ईमेल में समस्या का संक्षिप्त विवरण, संबंधित पेज का लिंक और समस्या आने का समय लिखें। यदि रजिस्ट्रेशन से जुड़ी समस्या है, तो रजिस्ट्रेशन में उपयोग किए गए Google खाते से लॉगिन करके विवरण जाँचें।',
        'ईमेल में पासवर्ड, OTP, UPI PIN, बैंक लॉगिन विवरण या किसी सदस्य का अनावश्यक निजी डेटा न भेजें। भुगतान से जुड़ी समस्या में UTR साझा करने से पहले सुनिश्चित करें कि आप केवल आवश्यक जानकारी भेज रहे हैं।',
        'संपर्क ईमेल ngogrant454@gmail.com है। फ़ॉर्म आपके डिवाइस का ईमेल ऐप खोलता है; संदेश भेजने के लिए आपको वहाँ Send दबाना होगा।'
      ] : [
        'When asking for support, include a short description of the issue, the relevant page link and when the problem occurred. For registration issues, check the details while signed in with the Google account used for registration.',
        'Never send passwords, one-time passcodes, UPI PINs, bank login credentials or unnecessary personal information about members by email. Share only the information needed to explain a payment issue.',
        'The contact email is ngogrant454@gmail.com. The form opens your device’s email app; you must press Send there to submit the message.'
      ]
    },
    terms: {
      heading: hi ? 'सुरक्षित और जिम्मेदार उपयोग' : 'Responsible use',
      paragraphs: hi ? [
        'केवल वही संस्था संबंधी जानकारी प्रकाशित करें जिसे साझा करने की अनुमति आपके पास है। दूसरे लोगों की तस्वीर, संपर्क जानकारी, दस्तावेज़ या सामग्री प्रकाशित करने से पहले आवश्यक सहमति और अधिकार सुनिश्चित करें।',
        'प्लेटफ़ॉर्म की सुविधाएँ तकनीकी उपलब्धता, सुरक्षा और रखरखाव पर निर्भर करती हैं। अपने संगठन के महत्वपूर्ण रिकॉर्ड की अलग सुरक्षित प्रति रखें और वित्तीय जानकारी की शुद्धता की जाँच करें।'
      ] : [
        'Publish only organization information that you are authorized to share. Ensure you have the necessary permission and rights before publishing other people’s photos, contact details, documents or content.',
        'Platform features depend on technical availability, security and maintenance. Keep a separate secure copy of important organizational records and check the accuracy of financial entries.'
      ]
    },
    disclaimer: {
      heading: hi ? 'निर्णय लेने से पहले जाँच करें' : 'Verify before making decisions',
      paragraphs: hi ? [
        'किसी संस्था की प्रोफ़ाइल या उपयोगकर्ता द्वारा अपलोड की गई रिपोर्ट को अंतिम प्रमाण न मानें। संस्था की पहचान, पंजीकरण विवरण, काम और भुगतान संबंधी जानकारी की स्वतंत्र पुष्टि करें।',
        'All NGO Connect जानकारी साझा करने और रिकॉर्ड व्यवस्थित करने का डिजिटल मंच है। यह सरकारी विभाग, वित्तीय संस्था या कानूनी सलाहकार का विकल्प नहीं है।'
      ] : [
        'Do not treat an organization profile or user-uploaded report as conclusive proof. Independently verify the organization’s identity, registration details, work and payment information.',
        'All NGO Connect is a digital platform for sharing information and organizing records. It is not a government department, financial institution or substitute for legal advice.'
      ]
    }
  };
  const guide = guideContent[page];
  return <div className="public-site public-info-site">
    <header className="public-header" style={{ backgroundImage: "linear-gradient(90deg, rgba(255,255,255,.90), rgba(255,255,255,.60)), url(https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=2000&q=85)", backgroundPosition: "center", backgroundSize: "cover", backgroundRepeat: "no-repeat" }}>
      <a className="public-brand" href="/" aria-label="All NGO Connect home"><span className="brand-mark"><Leaf size={23}/></span><span className="brand-name-stack"><span className="brand-name-banner"><span>All NGO</span><span>Connect</span></span><small>{hi ? 'मजबूत समुदाय। बेहतर बदलाव।' : 'Stronger communities. Better impact.'}</small></span></a>
      <nav className="public-nav" aria-label={hi ? "मुख्य लिंक" : "Main links"}><a href="/ngo-list">{hi ? "अपना NGO" : "Your NGO"}</a><a href="/official-ngo-list">{hi ? "NGO सूची" : "NGO List"}</a></nav>
      <div className="public-actions"><button className="language-button" onClick={() => setLanguage(hi ? 'en' : 'hi')}>{hi ? 'English' : 'हिन्दी'}</button><a className="outline-button" href="/">{hi ? 'होम पेज' : 'Home page'}</a></div>
    </header>
    <main className="public-info-main"><span className="public-kicker"><HeartHandshake size={16}/>ALL NGO CONNECT</span><h1>{data.title}</h1><p className="public-info-intro">{data.intro}</p><div className="public-info-list">{data.points.map((point, index) => <article key={point}><span>{index + 1}</span><p>{point}</p></article>)}</div><section className="public-info-guide" aria-labelledby="public-info-guide-title" style={{ maxWidth: 900, margin: '28px auto', padding: 'clamp(18px, 3vw, 30px)', borderRadius: 18, background: '#ffffff', border: '1px solid #dbeafe', boxShadow: '0 10px 26px rgba(15,23,42,.06)' }}><h2 id="public-info-guide-title" style={{ marginTop: 0 }}>{guide.heading}</h2>{guide.paragraphs.map((paragraph, index) => <p key={index} style={{ lineHeight: 1.8, color: '#334155' }}>{paragraph}</p>)}</section>{page === 'contact' && <section aria-labelledby="contact-form-title" style={{ maxWidth: 760, margin: '28px auto', padding: 22, borderRadius: 18, background: 'linear-gradient(135deg, #eff6ff, #f0fdf4)', border: '1px solid #bfdbfe', boxShadow: '0 12px 28px rgba(15,23,42,.10)' }}><h2 id="contact-form-title" style={{ marginTop: 0 }}>{hi ? 'हमें संदेश भेजें' : 'Send us a message'}</h2><p>{hi ? 'संपर्क ईमेल:' : 'Contact email:'} <a href="mailto:ngogrant454@gmail.com" style={{ fontWeight: 700, color: '#075985' }}>ngogrant454@gmail.com</a></p><form onSubmit={submitContactForm} style={{ display: 'grid', gap: 12 }}><label style={{ display: 'grid', gap: 5 }}>{hi ? 'आपका नाम' : 'Your name'}<input required maxLength={100} autoComplete="name" value={contactForm.name} onChange={e => setContactForm({ ...contactForm, name: e.target.value })} style={{ padding: 12, borderRadius: 9, border: '1px solid #cbd5e1' }} /></label><label style={{ display: 'grid', gap: 5 }}>{hi ? 'आपका ईमेल' : 'Your email'}<input required type="email" maxLength={254} autoComplete="email" value={contactForm.email} onChange={e => setContactForm({ ...contactForm, email: e.target.value })} style={{ padding: 12, borderRadius: 9, border: '1px solid #cbd5e1' }} /></label><label style={{ display: 'grid', gap: 5 }}>{hi ? 'विषय' : 'Subject'}<input required maxLength={150} value={contactForm.subject} onChange={e => setContactForm({ ...contactForm, subject: e.target.value })} style={{ padding: 12, borderRadius: 9, border: '1px solid #cbd5e1' }} /></label><label style={{ display: 'grid', gap: 5 }}>{hi ? 'आपका संदेश' : 'Your message'}<textarea required minLength={5} maxLength={5000} rows={6} value={contactForm.message} onChange={e => setContactForm({ ...contactForm, message: e.target.value })} style={{ padding: 12, borderRadius: 9, border: '1px solid #cbd5e1', resize: 'vertical' }} /></label><button type="submit" className="primary-button" style={{ justifySelf: 'start' }}>{hi ? 'ईमेल ऐप में संदेश खोलें' : 'Open message in email app'} <ArrowUpRight size={17}/></button>{contactNotice && <p role="status" style={{ margin: 0, color: '#166534' }}>{contactNotice}</p>}</form><small style={{ display: 'block', marginTop: 12, color: '#475569' }}>{hi ? 'ध्यान दें: यह फ़ॉर्म आपके डिवाइस का ईमेल ऐप खोलता है। संदेश तभी भेजा जाएगा जब आप वहाँ Send दबाएँ।' : 'Note: This form opens your device email app. The message is sent only when you press Send there.'}</small></section>}<a className="primary-button public-info-home" href="/">{hi ? 'होम पेज पर वापस जाएँ' : 'Back to home'} <ArrowUpRight size={17}/></a></main>
    <footer className="public-footer"><span>© 2026 All NGO Connect</span></footer>
  </div>;
}

function PrivacyPolicyPage({ language, setLanguage }: { language: Language; setLanguage: (language: Language) => void }) {
  const hi = language === 'hi';
  return <div className="public-site">
    <header className="public-header" style={{ backgroundImage: "linear-gradient(90deg, rgba(255,255,255,.90), rgba(255,255,255,.60)), url(https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=2000&q=85)", backgroundPosition: "center", backgroundSize: "cover", backgroundRepeat: "no-repeat" }}>
      <a className="public-brand" href="/" aria-label="All NGO Connect home"><span className="brand-mark"><Leaf size={23}/></span><span className="brand-name-stack"><span className="brand-name-banner"><span>All NGO</span><span>Connect</span></span><small>{hi ? 'मजबूत समुदाय। बेहतर बदलाव।' : 'Stronger communities. Better impact.'}</small></span></a>
      <nav className="public-nav" aria-label={hi ? "मुख्य लिंक" : "Main links"}><a href="/ngo-list">{hi ? "अपना NGO" : "Your NGO"}</a><a href="/official-ngo-list">{hi ? "NGO सूची" : "NGO List"}</a></nav>
      <div className="public-actions"><button className="language-button" onClick={() => setLanguage(hi ? 'en' : 'hi')}>{hi ? 'English' : 'हिन्दी'}</button><a className="outline-button" href="/">{hi ? 'होम पेज' : 'Home page'}</a></div>
    </header>
    <main className="ngo-directory-main">
      <a className="directory-back-link" href="/"><ArrowLeft size={17}/>{hi ? 'मुख्य पेज पर वापस जाएँ' : 'Back to home'}</a>
      <section className="ngo-directory-heading"><span className="public-kicker"><ShieldCheck size={15}/>ALL NGO CONNECT</span><h1>{hi ? 'प्राइवेसी पॉलिसी' : 'Privacy Policy'}</h1><p>{hi ? 'आपकी जानकारी को कैसे संभाला जाता है, इसकी जानकारी।' : 'How All NGO Connect handles your information.'}</p></section>
      <section className="ngo-directory-panel">
        <h2>{hi ? '1. हम कौन-सी जानकारी लेते हैं' : '1. Information we collect'}</h2>
        <p>{hi ? 'NGO रजिस्ट्रेशन और सेवा चलाने के लिए संस्था का नाम, संपर्क व्यक्ति, ईमेल, फोन नंबर, राज्य, जिला, उद्देश्य और सब्सक्रिप्शन/भुगतान संदर्भ जैसी जानकारी ली जा सकती है।' : 'To register NGOs and operate the service, we may collect organization name, contact person, email, phone number, state, district, mission, and subscription or payment reference details.'}</p>
        <h2>{hi ? '2. जानकारी का उपयोग' : '2. How information is used'}</h2>
        <p>{hi ? 'जानकारी का उपयोग NGO रजिस्ट्रेशन की समीक्षा, खाते और सदस्यता प्रबंधन, भुगतान संदर्भ के सत्यापन, सहायता और प्लेटफ़ॉर्म की सुरक्षा के लिए किया जाता है।' : 'Information is used to review NGO registrations, manage accounts and subscriptions, verify payment references, provide support, and protect the platform.'}</p>
        <h2>{hi ? '3. लॉगिन और डेटा स्टोरेज' : '3. Sign-in and data storage'}</h2>
        <p>{hi ? 'Google लॉगिन का उपयोग खाते की पहचान के लिए किया जा सकता है। प्लेटफ़ॉर्म रिकॉर्ड Firebase सेवाओं में रखे जा सकते हैं। Google और Firebase की अपनी गोपनीयता शर्तें भी लागू होती हैं।' : 'Google sign-in may be used to authenticate accounts. Platform records may be stored using Firebase services. Google and Firebase privacy terms also apply to their services.'}</p>
        <h2>{hi ? '4. भुगतान की जानकारी' : '4. Payment information'}</h2>
        <p>{hi ? 'भुगतान की मैनुअल जाँच के लिए UTR या ट्रांज़ैक्शन संदर्भ लिया जा सकता है। अपना UPI PIN, पासवर्ड या OTP कभी साझा न करें। UTR अपने-आप में भुगतान की पुष्टि नहीं है।' : 'A UTR or transaction reference may be collected for manual payment review. Never share your UPI PIN, password, or OTP. A UTR alone does not confirm payment.'}</p>
        <h2>{hi ? '5. जानकारी साझा करना और सुरक्षा' : '5. Sharing and security'}</h2>
        <p>{hi ? 'जानकारी केवल प्लेटफ़ॉर्म चलाने, सुरक्षा, कानूनी आवश्यकता या सेवा प्रदाताओं के आवश्यक उपयोग के लिए साझा की जा सकती है। हम उचित सुरक्षा उपाय अपनाने का प्रयास करते हैं, लेकिन इंटरनेट पर किसी भी प्रणाली की पूर्ण सुरक्षा की गारंटी नहीं दी जा सकती।' : 'Information may be shared only as needed to operate the platform, maintain security, meet legal requirements, or use essential service providers. We take reasonable precautions, but no internet system can guarantee absolute security.'}</p>
        <h2>{hi ? '6. विज्ञापन, Google AdSense और कुकीज़' : '6. Advertising, Google AdSense, and cookies'}</h2>
        <p>{hi ? 'भविष्य में इस वेबसाइट पर विज्ञापन दिखाने के लिए Google AdSense या अन्य विज्ञापन सेवा का उपयोग किया जा सकता है। यदि विज्ञापन सेवाएँ सक्रिय की जाती हैं, तो Google और उसके साझेदार कुकीज़ या समान तकनीकों का उपयोग विज्ञापन दिखाने, उनकी प्रभावशीलता मापने, धोखाधड़ी रोकने और—जहाँ लागू हो तथा आपकी पसंद/सहमति के अधीन—विज्ञापनों को व्यक्तिगत बनाने के लिए कर सकते हैं।' : 'This website may use Google AdSense or other advertising services to display ads in the future. If advertising services are enabled, Google and its partners may use cookies or similar technologies to serve ads, measure performance, prevent fraud, and—where applicable and subject to your choices or consent—personalize advertising.'}</p>
        <p>{hi ? 'Google की विज्ञापन कुकीज़ और व्यक्तिगत विज्ञापनों के बारे में जानकारी तथा अपनी पसंद बदलने के लिए Google की Ads Settings देखें। ब्राउज़र सेटिंग में कुकीज़ नियंत्रित की जा सकती हैं; कुछ विकल्प बंद करने पर वेबसाइट या विज्ञापन की सुविधाएँ प्रभावित हो सकती हैं।' : 'For information about Google advertising cookies and to manage personalized-ad settings, visit Google Ads Settings. You can also control cookies in your browser settings; disabling some options may affect website or advertising features.'} <a href="https://adssettings.google.com/" target="_blank" rel="noreferrer">Google Ads Settings</a>.</p>
        <p>{hi ? 'जहाँ कानून के अनुसार आवश्यक हो, गैर-ज़रूरी कुकीज़ या व्यक्तिगत विज्ञापनों के लिए सहमति माँगी जाएगी। विज्ञापन सेवाएँ चालू होने पर इस नीति को वास्तविक उपयोग के अनुसार अपडेट किया जाएगा।' : 'Where legally required, consent will be requested for non-essential cookies or personalized advertising. This policy should be updated to reflect the actual services enabled on the site.'}</p>
        <h2>{hi ? '7. डेटा की अवधि और बाहरी सेवाएँ' : '7. Data retention and third-party services'}</h2>
        <p>{hi ? 'जानकारी उतनी अवधि तक रखी जा सकती है जितनी सेवा चलाने, सुरक्षा, रिकॉर्ड रखने या कानूनी दायित्वों के लिए आवश्यक हो। Google लॉगिन, Firebase और भविष्य में सक्रिय की जाने वाली विज्ञापन सेवाओं की अपनी शर्तें और गोपनीयता नीतियाँ लागू हो सकती हैं।' : 'Information may be retained for as long as needed to operate the service, maintain security, keep records, or meet legal obligations. Google Sign-In, Firebase, and any advertising services enabled in the future may have their own terms and privacy policies.'}</p>
        <h2>{hi ? '8. आपके विकल्प और संपर्क' : '8. Your choices and contact'}</h2>
        <p>{hi ? 'अपनी जानकारी देखने, सुधारने या हटाने के अनुरोध के लिए प्लेटफ़ॉर्म एडमिन से संपर्क करें। यह पॉलिसी समय-समय पर अपडेट हो सकती है।' : 'To request access, correction, or deletion of your information, contact the platform administrator. This policy may be updated from time to time.'}</p>
        <p><strong>{hi ? 'अंतिम अपडेट: 29 अक्टूबर 2026' : 'Last updated: October 29, 2026'}</strong></p>
      </section>
      <footer className="ngo-directory-footer">© 2026 All NGO Connect</footer>
    </main>
  </div>;
}


function CsrFundingArticlePage({ language, setLanguage }: { language: Language; setLanguage: (language: Language) => void }) {
  const hi = language === 'hi';
  const panel: React.CSSProperties = { marginTop: 20, padding: 'clamp(16px, 3vw, 26px)', borderRadius: 16, background: '#fff', border: '1px solid #dbeafe', boxShadow: '0 8px 22px rgba(15,23,42,.05)' };
  const para: React.CSSProperties = { lineHeight: 1.85, color: '#334155' };
  const sections = hi ? [
    { title: 'CSR क्या है?', body: ['CSR का पूरा नाम Corporate Social Responsibility है। भारत में Companies Act, 2013 और लागू नियमों के तहत कुछ कंपनियों पर निर्धारित शर्तों के अनुसार सामाजिक विकास से जुड़े कार्यों पर खर्च करने की जिम्मेदारी लागू होती है। परियोजनाएँ शिक्षा, स्वास्थ्य, कौशल विकास, पर्यावरण और अन्य पात्र क्षेत्रों से जुड़ी हो सकती हैं।', 'CSR फंड अपने-आप मिलने वाला अनुदान नहीं है। कंपनी अपनी नीति, प्राथमिकताओं, बजट और लागू कानून के अनुसार प्रस्तावों का मूल्यांकन करती है। आवेदन से पहले कंपनी की आधिकारिक CSR नीति और वर्तमान नियम पढ़ें।'] },
    { title: 'किन क्षेत्रों में परियोजना प्रस्ताव दिया जा सकता है?', body: ['संभावित विषयों में शिक्षा और डिजिटल सीखना, स्वास्थ्य और पोषण, महिला सशक्तिकरण, कौशल प्रशिक्षण, ग्रामीण विकास, स्वच्छता और पर्यावरण संरक्षण शामिल हो सकते हैं। ये केवल उदाहरण हैं, स्वीकृति की गारंटी नहीं। परियोजना की पात्रता उसके वास्तविक उद्देश्य, गतिविधियों और लागू CSR नियमों पर निर्भर करती है।'] },
    { title: 'NGO को कौन-से दस्तावेज़ तैयार रखने चाहिए?', body: ['संस्था की कानूनी स्थिति के अनुसार पंजीकरण प्रमाणपत्र, ट्रस्ट डीड या governing document, PAN और बैंक विवरण, वित्तीय विवरण तथा लागू ऑडिट रिपोर्ट व्यवस्थित रखें। जहाँ लागू हो, 12A/80G संबंधी दस्तावेज़ और CSR-1 पंजीकरण की आवश्यकताएँ जाँचें।', '12A, 80G और CSR-1 अलग-अलग उद्देश्य रखते हैं; एक दूसरे का विकल्प नहीं है। सभी संस्थाओं पर एक जैसी शर्तें लागू नहीं होतीं। अपनी पात्रता आधिकारिक नियमों और संबंधित कंपनी से सत्यापित करें।'] },
    { title: 'मजबूत परियोजना प्रस्ताव कैसे बनाएँ?', body: ['समस्या और लक्षित समुदाय स्पष्ट करें। उद्देश्य, गतिविधियाँ, समय-सीमा और अपेक्षित परिणाम लिखें। मदवार बजट और लागत का आधार दें। लाभार्थियों की संख्या और परिणाम मापने का तरीका बताएँ। टीम का अनुभव, जोखिम और रिपोर्टिंग की व्यवस्था भी समझाएँ।', 'कंपनी की CSR प्राथमिकताओं से मेल खाता, वास्तविक जानकारी पर आधारित प्रस्ताव भेजें। लाभार्थियों, पिछले काम या अनुमानित प्रभाव के बारे में बढ़ा-चढ़ाकर या बिना प्रमाण के दावा न करें।'] },
    { title: 'कंपनियों से संपर्क कैसे करें?', body: ['कंपनी की आधिकारिक वेबसाइट पर CSR नीति, वार्षिक रिपोर्ट और प्रस्ताव जमा करने की प्रक्रिया देखें। प्रस्ताव केवल कंपनी द्वारा प्रकाशित आधिकारिक ईमेल या पोर्टल से भेजें। संस्था का संक्षिप्त परिचय, परियोजना सारांश, बजट और संपर्क विवरण दें।', 'CSR फंड की गारंटी देने वाले अनजान एजेंटों से सावधान रहें। किसी शुल्क का भुगतान करने से पहले उसकी वैधता की स्वतंत्र पुष्टि करें। UPI PIN, OTP या पासवर्ड कभी साझा न करें।'] },
    { title: 'फंड मिलने के बाद पारदर्शिता', body: ['खर्च, गतिविधियों, लाभार्थियों और परिणामों का सही रिकॉर्ड रखें। स्वीकृत बजट और शर्तों के अनुसार राशि का उपयोग करें तथा समय पर प्रगति और वित्तीय रिपोर्ट दें। फोटो या व्यक्तिगत जानकारी प्रकाशित करने से पहले अनुमति और निजता का ध्यान रखें।'] },
    { title: 'निष्कर्ष', body: ['CSR सहायता की दिशा में उपयोगी शुरुआत है—पात्रता की जाँच, स्पष्ट परियोजना योजना, व्यवस्थित दस्तावेज़ और विश्वसनीय रिपोर्टिंग। आवेदन से पहले वर्तमान नियम और कंपनी की शर्तें आधिकारिक स्रोतों से जाँचें। कोई लेख या मंच फंड मिलने की गारंटी नहीं दे सकता।'] }
  ] : [
    { title: 'What is CSR?', body: ['CSR means Corporate Social Responsibility. Under the Companies Act, 2013 and applicable rules in India, certain companies are subject to requirements to spend on eligible social-development activities. Projects may relate to education, health, skills, the environment and other eligible areas.', 'CSR funding is not an automatic grant. Companies assess proposals against their policy, priorities, budget and applicable law. Read the company’s official CSR policy and current rules before applying.'] },
    { title: 'What project areas may be considered?', body: ['Possible topics include education and digital learning, health and nutrition, women’s empowerment, skills training, rural development, sanitation and environmental protection. These are examples, not a guarantee of approval. Eligibility depends on the project’s purpose, activities and applicable CSR rules.'] },
    { title: 'Which documents should an NGO prepare?', body: ['Depending on its legal form, an organization may need its registration certificate, trust deed or governing document, PAN and bank details, financial statements and applicable audit reports. Check whether 12A/80G-related documents and CSR-1 registration apply.', '12A, 80G and CSR-1 serve different purposes and are not interchangeable. Requirements vary. Verify eligibility using official rules and the company’s own requirements.'] },
    { title: 'How to prepare a clear project proposal', body: ['Describe the problem and the community to be served. Set out objectives, activities, timeline and expected outcomes. Provide an itemized budget and explain cost assumptions. Explain the intended number of beneficiaries, how results will be measured, team experience, risks and reporting arrangements.', 'Submit a fact-based proposal that aligns with the company’s CSR priorities. Do not exaggerate or make unsupported claims about beneficiaries, past work or impact.'] },
    { title: 'How to approach companies', body: ['Check the company’s official website for its CSR policy, annual report and proposal process. Use only the official email or portal it publishes. Include a concise organization profile, project summary, budget and contact details.', 'Be cautious of agents who guarantee CSR funding. Independently verify any fee before paying. Never share your UPI PIN, OTP or password.'] },
    { title: 'Transparency after funding', body: ['Maintain accurate records of spending, activities, beneficiaries and outcomes. Use funds according to the approved budget and conditions, and submit progress and financial reports on time. Consider consent and privacy before publishing photographs or personal information.'] },
    { title: 'Conclusion', body: ['A useful starting point is to check eligibility, prepare a clear project plan, organize documents and establish reliable reporting. Verify current rules and company requirements through official sources before applying. No article or platform can guarantee funding.'] }
  ];
  return <div className="public-site">
    <header className="public-header" style={{ background: 'linear-gradient(120deg,#eff6ff,#ecfdf5)' }}>
      <a className="public-brand" href="/" aria-label="All NGO Connect home"><span className="brand-mark"><Leaf size={23}/></span><span className="brand-name-stack"><span className="brand-name-banner"><span>All NGO</span><span>Connect</span></span><small>{hi ? 'मज़बूत समुदाय। बेहतर बदलाव।' : 'Stronger communities. Better impact.'}</small></span></a>
      <nav className="public-nav" aria-label={hi ? "मुख्य लिंक" : "Main links"}><a href="/ngo-list">{hi ? "अपना NGO" : "Your NGO"}</a><a href="/official-ngo-list">{hi ? "NGO सूची" : "NGO List"}</a></nav>
      <div className="public-actions"><button className="language-button" onClick={() => setLanguage(hi ? 'en' : 'hi')}>{hi ? 'English' : 'हिन्दी'}</button><a className="outline-button" href="/">{hi ? 'होम पेज' : 'Home page'}</a></div>
    </header>
    <main className="ngo-directory-main" style={{ maxWidth: 980 }}>
      <a className="directory-back-link" href="/">{hi ? '← मुख्य पेज पर वापस जाएँ' : '← Back to home'}</a>
      <section className="ngo-directory-heading"><span className="public-kicker">ALL NGO CONNECT · NGO RESOURCES</span><h1>{hi ? 'NGO को CSR फंड कैसे मिल सकता है?' : 'How Can an NGO Seek CSR Funding in India?'}</h1><p>{hi ? 'पात्रता, दस्तावेज़, परियोजना प्रस्ताव और कंपनियों से संपर्क की व्यावहारिक जानकारी।' : 'Practical information about eligibility, documents, project proposals and approaching companies.'}</p></section>
      <section style={{ margin:'18px 0', padding:'18px 20px', borderRadius:16, border:'1px solid #bfdbfe', background:'linear-gradient(120deg,#eff6ff,#ecfdf5)', display:'flex', flexWrap:'wrap', gap:14, alignItems:'center', justifyContent:'space-between' }}>
        <div><strong style={{color:'#0f3b64',fontSize:18}}>{hi ? 'अपनी संस्था की CSR जानकारी जमा करें' : 'Submit your organization for CSR review'}</strong><p style={{...para,margin:'5px 0 0'}}>{hi ? 'पात्रता, संस्था और परियोजना का पूरा विवरण आवेदन फ़ॉर्म में भरें।' : 'Complete the application with your organization, eligibility and project details.'}</p></div>
        <a className="primary-button" href="/csr-register">{hi ? 'CSR के लिए रजिस्टर करें' : 'Register for CSR'} <ArrowUpRight size={17}/></a>
      </section>
      <article>
        {sections.map((section, i) => <section key={section.title} style={{ ...panel, ...(i === sections.length - 1 ? { background: 'linear-gradient(135deg,#eff6ff,#f0fdf4)' } : {}) }}><h2>{section.title}</h2>{section.body.map((p, j) => <p key={j} style={para}>{p}</p>)}{i === 3 && <ol style={{ lineHeight: 1.9, color: '#334155', paddingLeft: 24 }}>{(hi ? ['समस्या और लक्षित समुदाय स्पष्ट करें।','उद्देश्य, गतिविधियाँ और समय-सीमा तय करें।','मदवार बजट और लागत का आधार दें।','परिणाम मापने और रिपोर्ट करने का तरीका बताएँ।'] : ['Describe the problem and target community.','Set objectives, activities and a timeline.','Provide an itemized budget and cost assumptions.','Explain how results will be measured and reported.']).map(x => <li key={x}>{x}</li>)}</ol>}</section>)}
        <section style={panel}><h2>{hi ? 'आधिकारिक जानकारी के स्रोत' : 'Official information sources'}</h2><p style={para}>{hi ? 'नियम बदल सकते हैं। आवेदन से पहले वर्तमान आधिकारिक जानकारी की पुष्टि करें।' : 'Rules may change. Verify current official information before applying.'}</p><ul style={{ lineHeight: 1.9 }}><li><a href="https://www.mca.gov.in/" target="_blank" rel="noreferrer">Ministry of Corporate Affairs (MCA), Government of India</a></li><li><a href="https://ngodarpan.gov.in/" target="_blank" rel="noreferrer">NGO Darpan portal</a></li></ul></section>
        <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.7, margin: '20px 4px' }}>{hi ? 'अस्वीकरण: यह लेख सामान्य शैक्षिक जानकारी के लिए है, कानूनी, कर या वित्तीय सलाह नहीं। CSR पात्रता संस्था और परियोजना के अनुसार बदल सकती है। आधिकारिक नियमों और योग्य पेशेवर से पुष्टि करें।' : 'Disclaimer: This article provides general educational information, not legal, tax or financial advice. CSR eligibility varies by organization and project. Verify official rules and consult a qualified professional.'}</p>
      </article>
      <section style={{ ...panel, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}><div><strong>All NGO Connect</strong><p style={{ ...para, marginBottom: 0 }}>{hi ? 'मज़बूत समुदाय। बेहतर बदलाव।' : 'Stronger communities. Better impact.'}</p></div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}><a className="outline-button" href="/ngo-list">{hi ? 'NGO सूची' : 'NGO Directory'}</a><a className="primary-button" href="/contact">{hi ? 'संपर्क करें' : 'Contact us'}</a></div></section>
      <footer className="ngo-directory-footer">© 2026 All NGO Connect · <a href="/privacy-policy">{hi ? 'प्राइवेसी पॉलिसी' : 'Privacy Policy'}</a> · <a href="/disclaimer">{hi ? 'अस्वीकरण' : 'Disclaimer'}</a></footer>
    </main>
  </div>;
}


function CsrRegistrationPage({ language, setLanguage }: { language: Language; setLanguage: (language: Language) => void }) {
  const hi = language === 'hi';
  const [form, setForm] = useState<Record<string, string>>({
    entityType: '', legalName: '', ngoName: '', pan: '', registrationNumber: '', registrationDate: '',
    state: '', district: '', address: '', website: '', contactName: '', designation: '', phone: '',
    email: '', twelveA: '', eightyG: '', csr1: '', crn: '', darpan: '', trackRecord: '',
    sectors: '', projectTitle: '', projectSummary: '', projectLocation: '', beneficiaries: '',
    budget: '', duration: '', outcomes: '', pastWork: '', registrationDoc: '', panDoc: '',
    taxDoc: '', csrDoc: '', auditDoc: '', proposalDoc: '', declaration: ''
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const update = (key: string, value: string) => setForm(current => ({ ...current, [key]: value }));
  const labels: Record<string, string> = hi ? {
    entityType:'संस्था का कानूनी प्रकार', legalName:'कानूनी पंजीकृत नाम', ngoName:'NGO / संस्था का सार्वजनिक नाम',
    pan:'संस्था का PAN नंबर', registrationNumber:'संस्था पंजीकरण नंबर', registrationDate:'पंजीकरण की तारीख',
    state:'राज्य', district:'जिला', address:'पूरा कार्यालय पता', website:'वेबसाइट / सोशल मीडिया लिंक',
    contactName:'अधिकृत संपर्क व्यक्ति', designation:'पद / जिम्मेदारी', phone:'मोबाइल नंबर',
    email:'ईमेल पता', twelveA:'12A / 12AB स्थिति या पंजीकरण विवरण', eightyG:'80G स्थिति या अनुमोदन विवरण',
    csr1:'क्या CSR-1 दाखिल किया है?', crn:'CSR Registration Number (CRN)',
    darpan:'NGO Darpan ID', trackRecord:'समान सामाजिक कार्य का अनुभव (वर्ष)',
    sectors:'कार्य के क्षेत्र', projectTitle:'प्रस्तावित परियोजना का नाम',
    projectSummary:'परियोजना का उद्देश्य और पूरा विवरण', projectLocation:'परियोजना का स्थान (गाँव / जिला / राज्य)',
    beneficiaries:'कितने लोगों को लाभ होगा और कौन-सा समुदाय?', budget:'अनुमानित बजट (₹)',
    duration:'परियोजना की अवधि', outcomes:'अपेक्षित परिणाम और सफलता कैसे मापेंगे?',
    pastWork:'पहले किए गए कार्य / उपलब्धियाँ', registrationDoc:'पंजीकरण प्रमाणपत्र का सुरक्षित दस्तावेज़ लिंक',
    panDoc:'PAN दस्तावेज़ लिंक', taxDoc:'12A/12AB और 80G दस्तावेज़ लिंक',
    csrDoc:'CSR-1 प्रमाणपत्र / acknowledgement लिंक', auditDoc:'ऑडिट रिपोर्ट / वार्षिक रिपोर्ट लिंक',
    proposalDoc:'विस्तृत परियोजना प्रस्ताव / बजट लिंक'
  } : {
    entityType:'Legal form of the organization', legalName:'Legal registered name', ngoName:'Public NGO / organization name',
    pan:'Organization PAN', registrationNumber:'Registration number', registrationDate:'Date of registration',
    state:'State', district:'District', address:'Full office address', website:'Website / social profile',
    contactName:'Authorized contact person', designation:'Designation / role', phone:'Mobile number',
    email:'Email address', twelveA:'12A / 12AB status or registration details', eightyG:'80G status or approval details',
    csr1:'Have you filed CSR-1?', crn:'CSR Registration Number (CRN)',
    darpan:'NGO Darpan ID', trackRecord:'Years of similar social-work experience',
    sectors:'Areas of work', projectTitle:'Proposed project title',
    projectSummary:'Project purpose and detailed description', projectLocation:'Project location (village / district / state)',
    beneficiaries:'Who will benefit and how many people?', budget:'Estimated project budget (INR)',
    duration:'Project duration', outcomes:'Expected outcomes and how will they be measured?',
    pastWork:'Previous work / achievements', registrationDoc:'Secure link to registration certificate',
    panDoc:'PAN document link', taxDoc:'12A/12AB and 80G document link',
    csrDoc:'CSR-1 certificate / acknowledgement link', auditDoc:'Audit report / annual report link',
    proposalDoc:'Detailed project proposal / budget link'
  };
  const requiredKeys = ['entityType','legalName','ngoName','pan','registrationNumber','state','district','contactName','phone','email','projectTitle','projectSummary','projectLocation','beneficiaries','budget','duration'];
  const field = (key: string, type = 'text', required = requiredKeys.includes(key)) => <label key={key} style={{ display:'grid', gap:6, color:'#1e293b', fontWeight:650 }}>{labels[key]}{required ? ' *' : ''}<input required={required} type={type} maxLength={key === 'projectSummary' || key === 'pastWork' || key === 'outcomes' ? 5000 : 300} value={form[key]} onChange={e => update(key,e.target.value)} style={{ width:'100%', boxSizing:'border-box', padding:'12px 13px', border:'1px solid #cbd5e1', borderRadius:10, background:'#fff', color:'#0f172a', fontWeight:400 }}/></label>;
  const area = (key: string, required = false) => <label key={key} style={{ display:'grid', gap:6, color:'#1e293b', fontWeight:650 }}>{labels[key]}{required ? ' *' : ''}<textarea required={required} rows={key === 'projectSummary' || key === 'outcomes' ? 5 : 3} maxLength={5000} value={form[key]} onChange={e => update(key,e.target.value)} style={{ width:'100%', boxSizing:'border-box', padding:12, border:'1px solid #cbd5e1', borderRadius:10, background:'#fff', color:'#0f172a', fontWeight:400, resize:'vertical' }}/></label>;
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setNotice('');
    if (!firebaseConfigured || !db || !auth) { setError(hi ? 'Firebase अभी उपलब्ध नहीं है। कृपया बाद में प्रयास करें।' : 'Firebase is not available. Please try again later.'); return; }
    setSaving(true);
    try {
      let user = auth.currentUser;
      if (!user) {
        const credential = await signInWithPopup(auth, new GoogleAuthProvider());
        user = credential.user;
      }
      if (!user.email || !user.emailVerified) throw new Error(hi ? 'कृपया सत्यापित Google ईमेल से लॉगिन करें।' : 'Please sign in with a verified Google email.');
      const payload = Object.fromEntries(Object.entries(form).map(([key,value]) => [key, value.trim()]));
      await addDoc(collection(db, 'csrApplications'), {
        ...payload, ownerUid:user.uid, ownerEmail:user.email, status:'PENDING_REVIEW',
        createdAt:serverTimestamp(), applicationType:'CSR_IMPLEMENTING_AGENCY'
      });
      setNotice(hi ? 'आपका CSR आवेदन समीक्षा के लिए जमा हो गया है। यह MCA CSR-1 फाइलिंग नहीं है।' : 'Your CSR application has been submitted for review. This is not an MCA CSR-1 filing.');
      setForm(current => Object.fromEntries(Object.keys(current).map(key => [key, ''])));
    } catch (e) { setError(e instanceof Error ? e.message : (hi ? 'आवेदन जमा नहीं हुआ।' : 'Application could not be submitted.')); }
    finally { setSaving(false); }
  };
  const section = (title: string, children: React.ReactNode, note?: string) => <section style={{ background:'#fff', border:'1px solid #dbeafe', borderRadius:16, padding:'clamp(16px,2.5vw,24px)', marginBottom:18 }}><h2 style={{ margin:'0 0 8px', color:'#0f3b64', fontSize:20 }}>{title}</h2>{note && <p style={{ margin:'0 0 16px', color:'#64748b', lineHeight:1.65 }}>{note}</p>}<div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,260px),1fr))', gap:14 }}>{children}</div></section>;
  return <div className="public-site">
    <header className="public-header" style={{ background:'linear-gradient(120deg,#eff6ff,#ecfdf5)' }}>
      <a className="public-brand" href="/" aria-label="All NGO Connect home"><span className="brand-mark"><Leaf size={23}/></span><span className="brand-name-stack"><span className="brand-name-banner"><span>All NGO</span><span>Connect</span></span><small>{hi ? 'मज़बूत समुदाय। बेहतर बदलाव।' : 'Stronger communities. Better impact.'}</small></span></a>
      <nav className="public-nav"><a href="/ngo-list">{hi ? 'अपना NGO' : 'Your NGO'}</a><a href="/official-ngo-list">{hi ? 'NGO सूची' : 'NGO List'}</a></nav>
      <div className="public-actions"><button className="language-button" onClick={() => setLanguage(hi ? 'en' : 'hi')}>{hi ? 'English' : 'हिन्दी'}</button><a className="outline-button" href="/csr-funding-for-ngos">{hi ? 'CSR जानकारी' : 'CSR Guide'}</a></div>
    </header>
    <main className="ngo-directory-main" style={{ maxWidth:1050 }}>
      <a className="directory-back-link" href="/csr-funding-for-ngos"><ArrowLeft size={17}/>{hi ? 'CSR जानकारी पर वापस जाएँ' : 'Back to CSR guide'}</a>
      <section className="ngo-directory-heading"><span className="public-kicker">ALL NGO CONNECT · CSR APPLICATION</span><h1>{hi ? 'CSR सहायता के लिए NGO आवेदन' : 'NGO Application for CSR Support'}</h1><p>{hi ? 'अपनी संस्था, कानूनी पात्रता और परियोजना की पूरी जानकारी भरें। सभी जरूरी दस्तावेज़ तैयार रखें।' : 'Share your organization, eligibility and project details. Keep relevant documents ready.'}</p></section>
      <div style={{ padding:16, marginBottom:18, borderRadius:14, background:'#fff7ed', border:'1px solid #fed7aa', color:'#7c2d12', lineHeight:1.75 }}>
        <strong>{hi ? 'महत्वपूर्ण जानकारी' : 'Important information'}</strong><p style={{ margin:'6px 0 0' }}>{hi ? 'यह All NGO Connect का प्रारंभिक आवेदन है, सरकारी CSR-1 फॉर्म नहीं। CSR-1 केवल पात्र संस्था MCA पोर्टल पर निर्धारित प्रक्रिया से दाखिल करती है। आवेदन जमा करने से CSR Registration Number, सरकारी मान्यता या CSR फंड की मंजूरी नहीं मिलती।' : 'This is an initial application to All NGO Connect, not the government CSR-1 form. Eligible entities file CSR-1 through the prescribed MCA process. Submitting this application does not provide a CSR Registration Number, government recognition or funding approval.'}</p>
      </div>
      <form onSubmit={submit}>
        {section(hi ? '1. संस्था की जानकारी' : '1. Organization details', <>
          <label style={{display:'grid',gap:6,fontWeight:650,color:'#1e293b'}}>{labels.entityType} *<select required value={form.entityType} onChange={e=>update('entityType',e.target.value)} style={{padding:12,border:'1px solid #cbd5e1',borderRadius:10,background:'#fff'}}><option value="">{hi?'चुनें':'Select'}</option>{['Section 8 Company','Registered Public Trust','Registered Society','Government-established entity','Statutory body','Other / Not sure'].map(x=><option key={x}>{x}</option>)}</select></label>
          {field('legalName')}{field('ngoName')}{field('pan')}{field('registrationNumber')}{field('registrationDate','date',false)}{field('state')}{field('district')}{field('website','url',false)}{area('address',true)}
        </>,hi?'पंजीकरण प्रमाणपत्र, ट्रस्ट डीड / मेमोरेंडम और संस्था PAN की जानकारी भरें।':'Enter details from the registration certificate, trust deed / memorandum and organization PAN.')}
        {section(hi ? '2. संपर्क व्यक्ति' : '2. Contact person', <>{field('contactName')}{field('designation')}{field('phone','tel')}{field('email','email')}</>)}
        {section(hi ? '3. CSR पात्रता और पंजीकरण' : '3. CSR eligibility and registrations', <>
          {field('twelveA', 'text', false)}{field('eightyG','text',false)}
          <label style={{display:'grid',gap:6,fontWeight:650,color:'#1e293b'}}>{labels.csr1}<select value={form.csr1} onChange={e=>update('csr1',e.target.value)} style={{padding:12,border:'1px solid #cbd5e1',borderRadius:10,background:'#fff'}}><option value="">{hi?'चुनें':'Select'}</option><option>Yes</option><option>No</option><option>In process</option><option>Not sure</option></select></label>
          {field('crn','text',false)}{field('darpan','text',false)}{field('trackRecord','number',false)}
        </>,hi?'CSR-1, CRN, कर-पंजीकरण और अनुभव की स्थिति सही-सही बताएँ। सभी संस्थाओं के लिए पात्रता समान नहीं होती।':'Provide accurate CSR-1, CRN, tax-registration and experience details. Eligibility conditions vary by entity type.')}
        {section(hi ? '4. कार्यक्षेत्र और परियोजना प्रस्ताव' : '4. Focus areas and project proposal', <>
          {area('sectors',true)}{field('projectTitle')}{area('projectSummary',true)}{field('projectLocation')}{field('beneficiaries')}{field('budget','number')}{field('duration')}{area('outcomes',true)}{area('pastWork',false)}
        </>,hi?'परियोजना का उद्देश्य, लाभार्थी, स्थान, बजट और मापे जा सकने वाले परिणाम स्पष्ट लिखें।':'Describe the project purpose, beneficiaries, location, budget and measurable outcomes clearly.')}
        {section(hi ? '5. दस्तावेज़ों के लिंक (वैकल्पिक)' : '5. Document links (optional)', <>
          {field('registrationDoc','url',false)}{field('panDoc','url',false)}{field('taxDoc','url',false)}{field('csrDoc','url',false)}{field('auditDoc','url',false)}{field('proposalDoc','url',false)}
        </>,hi?'दस्तावेज़ किसी सुरक्षित ड्राइव लिंक पर रखें और केवल अधिकृत व्यक्ति को देखने की अनुमति दें। अभी इस फ़ॉर्म में फ़ाइल अपलोड नहीं होता; यहाँ सुरक्षित लिंक दें।':'Store files in a secure drive and grant access only to authorized reviewers. This form does not upload files; provide secure links instead.')}
        <section style={{background:'#f8fafc',border:'1px solid #cbd5e1',borderRadius:16,padding:20,marginBottom:18}}>
          <label style={{display:'flex',gap:10,alignItems:'flex-start',lineHeight:1.65,color:'#334155'}}><input type="checkbox" required checked={form.declaration==='yes'} onChange={e=>update('declaration',e.target.checked?'yes':'')} style={{marginTop:5}}/><span>{hi?'मैं पुष्टि करता/करती हूँ कि दी गई जानकारी मेरी जानकारी के अनुसार सही है, संस्था की ओर से आवेदन करने का अधिकार है और समीक्षा के लिए जानकारी साझा करने की अनुमति है।':'I confirm that the information is accurate to the best of my knowledge, I am authorized to apply on behalf of the organization, and I consent to sharing these details for review.'} *</span></label>
          <p style={{fontSize:13,color:'#64748b',lineHeight:1.7,marginBottom:0}}>{hi?'कृपया PAN, मोबाइल, ईमेल या दस्तावेज़ लिंक केवल तभी दें जब आपको उन्हें साझा करने का अधिकार हो। UPI PIN, OTP, पासवर्ड या बैंक लॉगिन विवरण कभी न दें।':'Share PAN, contact details and document links only when authorized. Never provide UPI PINs, OTPs, passwords or bank login credentials.'}</p>
        </section>
        {error && <p role="alert" style={{color:'#b91c1c',fontWeight:600}}>{error}</p>}
        {notice && <p role="status" style={{padding:14,borderRadius:12,background:'#ecfdf5',color:'#166534',fontWeight:650}}>{notice}</p>}
        <div style={{display:'flex',gap:12,flexWrap:'wrap',justifyContent:'flex-end',marginBottom:24}}><a className="outline-button" href="/csr-funding-for-ngos">{hi?'वापस जाएँ':'Go back'}</a><button className="primary-button" type="submit" disabled={saving}>{saving?(hi?'जमा हो रहा है…':'Submitting…'):(hi?'CSR आवेदन जमा करें':'Submit CSR application')} <ArrowUpRight size={17}/></button></div>
      </form>
      <section style={{...{background:'#eff6ff',border:'1px solid #bfdbfe',borderRadius:14,padding:18,lineHeight:1.75},marginBottom:24}}><strong>{hi?'आधिकारिक जानकारी':'Official information'}</strong><p style={{margin:'6px 0'}}>{hi?'MCA के CSR नियम और आधिकारिक CSR Exchange पोर्टल पर पात्रता तथा पंजीकरण की पुष्टि करें।':'Verify eligibility and registration on the MCA CSR rules and the official CSR Exchange portal.'}</p><a href="https://csrxchange.gov.in/Frontend/faq" target="_blank" rel="noreferrer">National CSR Exchange FAQs ↗</a> · <a href="https://www.mca.gov.in/" target="_blank" rel="noreferrer">MCA ↗</a></section>
      <footer className="ngo-directory-footer">© 2026 All NGO Connect</footer>
    </main>
  </div>;
}

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem('ngo-connect-language');
      return saved === 'en' ? 'en' : 'hi';
    } catch {
      return 'hi';
    }
  });
  useEffect(() => {
    document.documentElement.lang = language;
    try { window.localStorage.setItem('ngo-connect-language', language); } catch { /* Storage may be unavailable. */ }
  }, [language]);

  // One shared back-to-top control for every route and dashboard page.
  useEffect(() => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'site-scroll-top';
    button.textContent = '↑';
    button.setAttribute('aria-label', 'Scroll to top');
    button.title = 'Back to top';
    button.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    const updateVisibility = () => {
      button.classList.toggle('site-scroll-top-visible', window.scrollY > 240);
    };
    document.body.appendChild(button);
    window.addEventListener('scroll', updateVisibility, { passive: true });
    updateVisibility();
    return () => {
      window.removeEventListener('scroll', updateVisibility);
      button.remove();
    };
  }, []);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    const privatePath = ['/ngo-admin', '/ngo-workspace', '/members', '/member-verify'].some(prefix => path === prefix || path.startsWith(prefix + '/'));
    const routeMeta: Record<string, { title: string; description: string }> = {
      '/': { title: 'All NGO Connect | NGO Directory & Community Platform', description: 'Discover community organizations and learn how All NGO Connect helps NGOs organize their work, members, programs and reports.' },
      '/ngo-list': { title: 'NGO Directory | All NGO Connect', description: 'Explore NGOs listed on All NGO Connect and learn about their missions and community work.' },
      '/csr-register': { title: (language === 'hi' ? 'CSR सहायता के लिए NGO आवेदन' : 'NGO Application for CSR Support') + ' | All NGO Connect', description: 'Submit organization, eligibility and project details for CSR application review.' },
      '/csr-funding-for-ngos': { title: (language === 'hi' ? 'NGO को CSR फंड कैसे मिल सकता है?' : 'How Can an NGO Seek CSR Funding?') + ' | All NGO Connect', description: 'CSR funding for NGOs in India: eligibility checks, project preparation, documents, company outreach and transparency.' },
      '/official-ngo-list': { title: 'Public NGO Resources | All NGO Connect', description: 'Browse public NGO resources. Listings do not by themselves confirm government recognition or endorsement.' },
      '/about': { title: 'About Us | All NGO Connect', description: 'Learn about All NGO Connect, a platform designed to help community organizations share information and organize their work.' },
      '/services': { title: 'Our Services | All NGO Connect', description: 'Explore All NGO Connect features for NGO profiles, member management, donations, programs and reports.' },
      '/features': { title: 'Platform Features | All NGO Connect', description: 'Learn how All NGO Connect supports NGO directories, membership workflows, program records and reporting.' },
      '/contact': { title: 'Contact Us | All NGO Connect', description: 'Contact All NGO Connect at ngogrant454@gmail.com for questions about the platform.' },
      '/privacy-policy': { title: 'Privacy Policy | All NGO Connect', description: 'Read how All NGO Connect handles account information, website data and advertising cookies.' },
      '/terms-of-use': { title: 'Terms & Conditions | All NGO Connect', description: 'Read the terms that apply to using the All NGO Connect platform.' },
      '/terms': { title: 'Terms & Conditions | All NGO Connect', description: 'Read the terms that apply to using the All NGO Connect platform.' },
      '/disclaimer': { title: 'Disclaimer | All NGO Connect', description: 'Understand the limits of NGO listings, user-provided information and payment references on All NGO Connect.' }
    };
    const meta = routeMeta[path] || (path.startsWith('/ngo/') ? { title: 'NGO Profile | All NGO Connect', description: 'View NGO profile information shared on All NGO Connect. Contact the organization to verify details before making decisions.' } : { title: 'All NGO Connect', description: 'All NGO Connect helps community organizations share information and organize their work.' });
    document.title = meta.title;
    document.documentElement.lang = language;
    const setMeta = (selector: string, attribute: string, value: string) => {
      let element = document.head.querySelector(selector) as HTMLMetaElement | null;
      if (!element) {
        element = document.createElement('meta');
        const parts = selector.match(/\[(name|property)="([^"]+)"\]/);
        if (parts) element.setAttribute(parts[1], parts[2]);
        document.head.appendChild(element);
      }
      element.setAttribute(attribute, value);
    };
    setMeta('meta[name="description"]', 'content', meta.description);
    setMeta('meta[name="robots"]', 'content', privatePath ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
    setMeta('meta[property="og:title"]', 'content', meta.title);
    setMeta('meta[property="og:description"]', 'content', meta.description);
    setMeta('meta[name="twitter:title"]', 'content', meta.title);
    setMeta('meta[name="twitter:description"]', 'content', meta.description);
    const canonicalUrl = 'https://ngo-connect-jet.vercel.app' + (path === '/' ? '/' : path);
    setMeta('meta[property="og:url"]', 'content', canonicalUrl);
    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!privatePath) {
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = canonicalUrl;
    } else if (canonical) {
      canonical.remove();
    }
  }, [language]);

  // One-time, admin-only privacy cleanup for legacy public NGO documents.
  // Preserve/restore ownerUid before removing old public contact and payment-form fields.
  useEffect(() => {
    if (!authUser || !isSuperAdmin(authUser) || !firebaseConfigured) return;
    let cancelled = false;
    const cleanupLegacyPublicProfiles = async () => {
      const [ngoSnapshot, registrationSnapshot] = await Promise.all([
        getDocs(collection(db, 'ngos')),
        getDocs(collection(db, 'ngoRegistrations')),
      ]);
      const ownerByEmail = new Map<string, string>();
      registrationSnapshot.docs.forEach(item => {
        const data = item.data();
        if (data.email && data.ownerUid) ownerByEmail.set(String(data.email).toLowerCase(), String(data.ownerUid));
      });
      for (const item of ngoSnapshot.docs) {
        if (cancelled) return;
        const data = item.data();
        const hasLegacyPrivateFields = ['contactName', 'contactEmail', 'contactPhone', 'email', 'phone', 'paymentReference', 'paymentProofData', 'registrationFormData']
          .some(key => Object.prototype.hasOwnProperty.call(data, key));
        if (!hasLegacyPrivateFields) continue;
        const registrationId = String(data.registrationId || '');
        const linkedRegistration = registrationId ? registrationSnapshot.docs.find(reg => reg.id === registrationId) : undefined;
        const email = String(data.contactEmail || data.email || data.registrationFormData?.email || '').toLowerCase();
        const ownerUid = String(data.ownerUid || linkedRegistration?.data().ownerUid || ownerByEmail.get(email) || '');
        const patch: Record<string, any> = {
          contactName: deleteField(),
          contactEmail: deleteField(),
          contactPhone: deleteField(),
          email: deleteField(),
          phone: deleteField(),
          paymentReference: deleteField(),
          paymentProofData: deleteField(),
          registrationFormData: deleteField(),
        };
        if (ownerUid && !data.ownerUid) patch.ownerUid = ownerUid;
        await updateDoc(item.ref, patch);
      }
    };
    void cleanupLegacyPublicProfiles().catch(error => {
      console.warn('Legacy public NGO privacy cleanup could not complete. Check Firestore Rules and admin verification.', error);
    });
    return () => { cancelled = true; };
  }, [authUser?.uid, authUser?.emailVerified]);
  const [section, setSection] = useState<Section>('overview');
  const [showRegistration, setShowRegistration] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin-register') !== '1' || !authUser || !isSuperAdmin(authUser)) return;
    setShowRegistration(true);
    params.delete('admin-register');
    const remainingQuery = params.toString();
    window.history.replaceState({}, '', window.location.pathname + (remainingQuery ? `?${remainingQuery}` : '') + window.location.hash);
  }, [authUser]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [form, setForm] = useState({ name: '', contact: '', email: '', phone: '', state: '', district: '', mission: '', planId: '' });
  const [ngoImageData, setNgoImageData] = useState('');
  const [pendingRegistrations, setPendingRegistrations] = useState<Array<Record<string, unknown> & { id: string }>>([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [planForm, setPlanForm] = useState({ id: '', name: '', price: '300', durationDays: '30', description: '', active: true });
  const [planSaveBusy, setPlanSaveBusy] = useState(false);
  const [planMessage, setPlanMessage] = useState('');
  const [approvalBusyId, setApprovalBusyId] = useState('');
  const [registrationLoadError, setRegistrationLoadError] = useState('');
  const [selectedNgoDetails, setSelectedNgoDetails] = useState<Record<string, unknown> & { id: string } | null>(null);
  const [selectedNgoLoading, setSelectedNgoLoading] = useState(false);
  const openNgoDetails = async (ngoId: string) => {
    setSelectedNgoLoading(true);
    try {
      const snapshot = await getDoc(doc(db, 'ngos', ngoId));
      if (!snapshot.exists()) { notify('NGO की जानकारी नहीं मिली। सूची रीफ़्रेश करें।'); return; }
      setSelectedNgoDetails({ id: snapshot.id, ...snapshot.data() });
    } catch (error) {
      notify(error instanceof Error ? error.message : 'NGO की जानकारी लोड नहीं हुई।');
    } finally { setSelectedNgoLoading(false); }
  };
  const [ngoActionBusy, setNgoActionBusy] = useState(false);
  const changeNgoStatus = async () => {
    if (!authUser || !isSuperAdmin(authUser) || !selectedNgoDetails || ngoActionBusy) return;
    const currentStatus = String(selectedNgoDetails.status || '').toUpperCase();
    const isActive = ['LIVE', 'ACTIVE', 'APPROVED'].includes(currentStatus);
    const nextStatus = isActive ? 'INACTIVE' : 'LIVE';
    const ngoName = String(selectedNgoDetails.name || selectedNgoDetails.ngoName || 'NGO');
    if (!window.confirm(isActive ? `क्या “${ngoName}” को deactivate करना चाहते हैं? यह public NGO सूची से हट जाएगा।` : `क्या “${ngoName}” को फिर से LIVE करना चाहते हैं?`)) return;
    setNgoActionBusy(true);
    try {
      await updateDoc(doc(db, 'ngos', selectedNgoDetails.id), { status: nextStatus, updatedAt: serverTimestamp() });
      setSelectedNgoDetails(current => current ? { ...current, status: nextStatus } : current);
      setLiveNgos(current => current.map(ngo => ngo.id === selectedNgoDetails.id ? { ...ngo, status: nextStatus } : ngo));
      notify(isActive ? 'NGO deactivate कर दिया गया।' : 'NGO फिर से LIVE कर दिया गया।');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'NGO का status बदल नहीं सका। Firestore Rules जाँचें।');
    } finally { setNgoActionBusy(false); }
  };
  const deleteNgoPermanently = async () => {
    if (!authUser || !isSuperAdmin(authUser) || !selectedNgoDetails || ngoActionBusy) return;
    const ngoName = String(selectedNgoDetails.name || selectedNgoDetails.ngoName || 'NGO');
    if (!window.confirm(`चेतावनी: “${ngoName}” का मुख्य NGO रिकॉर्ड स्थायी रूप से delete होगा। यह कार्रवाई वापस नहीं हो सकती। क्या आगे बढ़ें?`)) return;
    if (!window.confirm('आखिरी पुष्टि: क्या आप वाकई इस NGO को हमेशा के लिए delete करना चाहते हैं?')) return;
    setNgoActionBusy(true);
    try {
      await deleteDoc(doc(db, 'ngos', selectedNgoDetails.id));
      setLiveNgos(current => current.filter(ngo => ngo.id !== selectedNgoDetails.id));
      setSelectedNgoDetails(null);
      notify('NGO का मुख्य रिकॉर्ड delete कर दिया गया। संबंधित सदस्य/दान/इवेंट रिकॉर्ड अलग से रह सकते हैं।');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'NGO delete नहीं हुआ। Firestore Rules जाँचें।');
    } finally { setNgoActionBusy(false); }
  };
  const [liveNgos, setLiveNgos] = useState<DashboardNgo[]>([]);
  const [liveMembers, setLiveMembers] = useState<DashboardRecord[]>([]);
  const [liveTransactions] = useState<DashboardRecord[]>([]);
  const [liveEvents, setLiveEvents] = useState<DashboardRecord[]>([]);
  const [liveDocuments, setLiveDocuments] = useState<DashboardRecord[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const [adminQrImage, setAdminQrImage] = useState('');
  const [qrSaveBusy, setQrSaveBusy] = useState(false);
  const [qrSaveMessage, setQrSaveMessage] = useState('');
  const [tickerMessages, setTickerMessages] = useState<Array<{ id: string; text: string; color: string; createdAt?: unknown }>>([]);
  const [tickerDraft, setTickerDraft] = useState('');
  const [tickerColor, setTickerColor] = useState('rainbow');
  const [tickerBusy, setTickerBusy] = useState(false);
  const [tickerMessage, setTickerMessage] = useState('');
  const [homepagePosts, setHomepagePosts] = useState<Array<{ id: string; text: string; textEn?: string; imageData?: string }>>([]);
  const [homepagePostText, setHomepagePostText] = useState('');
  const [homepagePostTextEn, setHomepagePostTextEn] = useState('');
  const [homepagePostImage, setHomepagePostImage] = useState('');
  const [homepagePostBusy, setHomepagePostBusy] = useState(false);
  const [homepagePostMessage, setHomepagePostMessage] = useState('');

  useEffect(() => {
    if (!authUser || !isSuperAdmin(authUser) || section !== 'subscriptions') return;
    let active = true;
    const unsubscribeQr = onSnapshot(doc(db, 'publicSettings', 'payment'), snapshot => {
      if (active && snapshot.exists() && typeof snapshot.data().qrImage === 'string') setAdminQrImage(snapshot.data().qrImage as string);
    }, () => { if (active) setQrSaveMessage('QR सेटिंग लोड नहीं हुई। Firestore Rules प्रकाशित हैं या नहीं जाँचें।'); });
    const unsubscribePlans = onSnapshot(collection(db, 'subscriptionPlans'), snapshot => {
      if (active) setSubscriptionPlans(snapshot.docs.map(item => ({ id: item.id, name: String(item.data().name || ''), price: Number(item.data().price) || 0, durationDays: Number(item.data().durationDays) || 0, description: String(item.data().description || ''), active: item.data().active === true })));
    }, () => { if (active) setPlanMessage('सब्सक्रिप्शन प्लान लोड नहीं हुए। Firestore Rules जाँचें।'); });
    const unsubscribeRegistrations = onSnapshot(collection(db, 'ngoRegistrations'), snapshot => {
      if (active) setPendingRegistrations(snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
    }, () => { if (active) setRegistrationLoadError('रजिस्ट्रेशन लोड नहीं हुए। Firestore rules प्रकाशित हैं या नहीं, जाँचें।'); });
    return () => { active = false; unsubscribeQr(); unsubscribePlans(); unsubscribeRegistrations(); };
  }, [authUser, section]);
  useEffect(() => {
    if (!authUser || !isSuperAdmin(authUser) || !firebaseConfigured) {
      setDashboardLoading(false);
      return;
    }
    let active = true;
    setDashboardLoading(true);
    setDashboardError('');
    // Super Admin must never subscribe to ngoMembers: member records are private to each NGO owner.
    const updateNgos = (ngoDocs: any[]) => ngoDocs.map(d => {
      const data = d.data();
      return { id: d.id, name: String(data.name || data.ngoName || 'NGO'), type: String(data.type || data.category || data.mission || 'Social organization'), city: String(data.city || data.district || data.location || data.state || '—'), status: String(data.status || 'UNKNOWN'), ownerUid: String(data.ownerUid || ''), people: null, imageData: String(data.imageData || data.logoUrl || data.logo || data.registrationFormData?.imageData || '') };
    });
    let ngoDocs: any[] = [];
    let events: DashboardRecord[] = [];
    let documents: DashboardRecord[] = [];
    const refresh = () => {
      if (!active) return;
      setLiveNgos(updateNgos(ngoDocs));
      setLiveMembers([]);
      setLiveEvents(events);
      setLiveDocuments(documents);
      setDashboardLoading(false);
    };
    const unsubscribers = [
      onSnapshot(collection(db, 'ngos'), snap => { ngoDocs = snap.docs; refresh(); }, error => { if (active) setDashboardError(`NGO सूची (ngos): ${error.message}`); }),
      onSnapshot(firestoreQuery(collection(db, 'ngoEvents'), where('approvalStatus', '==', 'APPROVED')), snap => { events = snap.docs.map(d => ({ id: d.id, ...d.data() } as DashboardRecord)); refresh(); }, error => { if (active) setDashboardError(`स्वीकृत कार्यक्रम (ngoEvents): ${error.message}`); }),
      onSnapshot(collection(db, 'ngoDocuments'), snap => { documents = snap.docs.map(d => ({ id: d.id, ...d.data() } as DashboardRecord)); refresh(); }, error => { if (active) setDashboardError(`दस्तावेज़ (ngoDocuments): ${error.message}`); }),
    ];
    return () => { active = false; unsubscribers.forEach(unsubscribe => unsubscribe()); };
  }, [authUser]);
  const savePaymentQr = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!authUser || !isSuperAdmin(authUser)) return;
    if (!adminQrImage) { setQrSaveMessage('पहले QR इमेज चुनें।'); return; }
    setQrSaveBusy(true); setQrSaveMessage('');
    try {
      await setDoc(doc(db, 'publicSettings', 'payment'), { qrImage: adminQrImage, updatedAt: serverTimestamp(), updatedBy: authUser.email || '' }, { merge: true });
      setQrSaveMessage('UPI QR इमेज सेव हो गई। यह रजिस्ट्रेशन फ़ॉर्म पर दिखाई जाएगी।');
    } catch (error) {
      setQrSaveMessage(error instanceof Error ? error.message : 'QR सेव नहीं हुआ। Firestore Rules जाँचें।');
    } finally { setQrSaveBusy(false); }
  };
  const saveSubscriptionPlan = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!authUser || !isSuperAdmin(authUser)) return;
    const price = Number(planForm.price);
    const durationDays = Number(planForm.durationDays);
    if (!planForm.name.trim() || !Number.isFinite(price) || price <= 0 || !Number.isInteger(durationDays) || durationDays < 1 || durationDays > 3650) {
      setPlanMessage('प्लान का नाम, ₹1 या अधिक फीस और 1–3650 दिनों की वैधता भरें।');
      return;
    }
    setPlanSaveBusy(true);
    setPlanMessage('');
    try {
      const payload = { name: planForm.name.trim(), price, durationDays, description: planForm.description.trim(), active: planForm.active, updatedAt: serverTimestamp(), updatedBy: authUser.email || '' };
      if (planForm.id) await updateDoc(doc(db, 'subscriptionPlans', planForm.id), payload);
      else await addDoc(collection(db, 'subscriptionPlans'), { ...payload, createdAt: serverTimestamp(), createdBy: authUser.email || '' });
      const refreshed = await getDocs(collection(db, 'subscriptionPlans'));
      setSubscriptionPlans(refreshed.docs.map(item => ({ id: item.id, name: String(item.data().name || ''), price: Number(item.data().price) || 0, durationDays: Number(item.data().durationDays) || 0, description: String(item.data().description || ''), active: item.data().active === true })));
      setPlanForm({ id: '', name: '', price: '300', durationDays: '30', description: '', active: true });
      setPlanMessage('सब्सक्रिप्शन प्लान सेव हो गया।');
    } catch (error) {
      setPlanMessage(error instanceof Error ? error.message : 'प्लान सेव नहीं हुआ। Firestore Rules जाँचें।');
    } finally { setPlanSaveBusy(false); }
  };
  const toggleSubscriptionPlan = async (plan: SubscriptionPlan) => {
    try {
      await updateDoc(doc(db, 'subscriptionPlans', plan.id), { active: !plan.active, updatedAt: serverTimestamp(), updatedBy: authUser?.email || '' });
      setSubscriptionPlans(current => current.map(item => item.id === plan.id ? { ...item, active: !item.active } : item));
      setPlanMessage(plan.active ? 'प्लान बंद कर दिया गया।' : 'प्लान फिर से सक्रिय है।');
    } catch (error) { setPlanMessage(error instanceof Error ? error.message : 'प्लान की स्थिति बदली नहीं जा सकी।'); }
  };
  const handleQrFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setQrSaveMessage('कृपया JPG, PNG या WebP इमेज चुनें।'); return; }
    if (file.size > 500 * 1024) { setQrSaveMessage('QR इमेज 500 KB से छोटी रखें। जरूरत हो तो इमेज compress करें।'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') { setAdminQrImage(reader.result); setQrSaveMessage('इमेज चुनी गई है। इसे वेबसाइट पर लागू करने के लिए सेव करें।'); }
    };
    reader.onerror = () => setQrSaveMessage('इमेज पढ़ी नहीं जा सकी। दूसरी इमेज चुनें।');
    reader.readAsDataURL(file);
  };
  const approveRegistration = async (registration: Record<string, unknown> & { id: string }) => {
    if (!registration.paymentReference || String(registration.paymentReference).trim().length < 4) {
      notify('पहले UTR/भुगतान संदर्भ लें और बैंक/UPI रिकॉर्ड से सत्यापित करें।');
      return;
    }
    if (!window.confirm('क्या आपने भुगतान को बैंक/UPI रिकॉर्ड से सत्यापित कर लिया है? पुष्टि के बाद NGO LIVE होगा।')) return;
    setApprovalBusyId(registration.id);
    try {
      const registrationRef = doc(db, 'ngoRegistrations', registration.id);
      // A transaction re-checks status on the server, preventing duplicate LIVE NGOs
      // if two admins click Activate at nearly the same time.
      const activatedNgoId = await runTransaction(db, async transaction => {
        const current = await transaction.get(registrationRef);
        if (!current.exists()) throw new Error('रजिस्ट्रेशन नहीं मिला।');
        const data = current.data();
        if (data.status !== 'PENDING_PAYMENT') {
          throw new Error('यह रजिस्ट्रेशन पहले ही प्रोसेस हो चुका है। सूची रीफ़्रेश करें।');
        }
        if (!String(data.paymentReference || '').trim() || String(data.paymentReference).trim().length < 4) {
          throw new Error('भुगतान UTR उपलब्ध नहीं है।');
        }
        const planId = String(data.planId || '');
        if (!planId) throw new Error('इस रजिस्ट्रेशन में प्लान ID नहीं है। इस पुराने रिकॉर्ड को मैन्युअली जाँचें।');
        const planRef = doc(db, 'subscriptionPlans', planId);
        const planSnap = await transaction.get(planRef);
        if (!planSnap.exists()) throw new Error('चुना गया सब्सक्रिप्शन प्लान मौजूद नहीं है।');
        const plan = planSnap.data();
        const price = Number(data.planPrice);
        const durationDays = Number(data.planDurationDays);
        if (!Number.isFinite(price) || price < 0 || !Number.isInteger(durationDays) || durationDays < 1) throw new Error('प्लान की फीस या अवधि सही नहीं है।');
        const startedAt = Timestamp.now();
        const expiresAt = Timestamp.fromMillis(startedAt.toMillis() + durationDays * 24 * 60 * 60 * 1000);
        const ngoRef = doc(collection(db, 'ngos'));
        transaction.set(ngoRef, {
          name: String(data.name || ''),
          ngoName: String(data.name || ''),
          type: 'Social organization',
          description: String(data.mission || ''),
          mission: String(data.mission || ''),
          city: String(data.district || ''),
          district: String(data.district || ''),
          state: String(data.state || ''),
          // Keep private contact/payment details only in ngoRegistrations.
          // The public NGO document contains only directory-safe fields.
          imageData: String(data.imageData || ''),
          status: 'LIVE',
          ownerUid: String(data.ownerUid || ''),
          registrationId: registration.id,
          subscriptionPlanId: planId,
          subscriptionPlanName: String(plan.name || data.subscriptionPlan || ''),
          subscriptionPrice: price,
          subscriptionDurationDays: durationDays,
          subscriptionStartedAt: startedAt,
          subscriptionEndsAt: expiresAt,
          subscriptionStatus: 'ACTIVE',
          memberFee: 0,
          adminWhatsApp: '',
          createdAt: serverTimestamp(),
        });
        transaction.update(registrationRef, {
          status: 'ACTIVE', paymentStatus: 'VERIFIED', activatedNgoId: ngoRef.id,
          verifiedBy: authUser?.email || '', verifiedAt: serverTimestamp(),
          verifiedPlanPrice: price, verifiedPlanDurationDays: durationDays,
          subscriptionStartedAt: startedAt, subscriptionEndsAt: expiresAt,
        });
        return ngoRef.id;
      });
      setPendingRegistrations(current => current.map(item => item.id === registration.id ? { ...item, status: 'ACTIVE', paymentStatus: 'VERIFIED', activatedNgoId } : item));
      notify('भुगतान सत्यापित; NGO LIVE कर दिया गया।');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Approval नहीं हो पाया। Firestore rules प्रकाशित करें।');
    } finally { setApprovalBusyId(''); }
  };
  const submitRegistrationUtr = async (registration: Record<string, unknown> & { id: string }) => {
    if (!authUser || !isSuperAdmin(authUser) || registration.status !== 'PENDING_PAYMENT') return;
    const currentReference = String(registration.paymentReference || '');
    const entered = window.prompt('भुगतान का UTR / Transaction Reference दर्ज करें:', currentReference);
    if (entered === null) return;
    const paymentReference = entered.trim();
    if (paymentReference.length < 4 || paymentReference.length > 80) {
      notify('UTR कम से कम 4 और अधिकतम 80 अक्षरों का होना चाहिए।');
      return;
    }
    try {
      await updateDoc(doc(db, 'ngoRegistrations', registration.id), {
        paymentReference,
        paymentStatus: 'SUBMITTED_FOR_REVIEW',
        paymentReferenceUpdatedAt: serverTimestamp(),
        paymentReferenceUpdatedBy: authUser.email || '',
      });
      setPendingRegistrations(current => current.map(item => item.id === registration.id ? { ...item, paymentReference, paymentStatus: 'SUBMITTED_FOR_REVIEW' } : item));
      notify('UTR सेव हो गया। भुगतान सत्यापित करने के बाद Approve करें।');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'UTR सेव नहीं हुआ। Firestore Rules जाँचें।');
    }
  };
  const rejectRegistration = async (registration: Record<string, unknown> & { id: string }) => {
    if (!authUser || !isSuperAdmin(authUser) || registration.status !== 'PENDING_PAYMENT') return;
    const name = String(registration.name || 'यह NGO');
    if (!window.confirm(`“${name}” का रजिस्ट्रेशन Reject करना चाहते हैं? यह सार्वजनिक LIVE सूची में नहीं आएगा।`)) return;
    setApprovalBusyId(registration.id);
    try {
      await updateDoc(doc(db, 'ngoRegistrations', registration.id), {
        status: 'REJECTED',
        rejectionReason: 'Rejected by Super Admin',
        rejectedBy: authUser.email || '',
        rejectedAt: serverTimestamp(),
      });
      setPendingRegistrations(current => current.map(item => item.id === registration.id ? { ...item, status: 'REJECTED' } : item));
      notify('रजिस्ट्रेशन Reject कर दिया गया।');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'रजिस्ट्रेशन Reject नहीं हुआ। Firestore Rules जाँचें।');
    } finally {
      setApprovalBusyId('');
    }
  };
  const t = copy[language];
  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, user => {
      // Any Google account may sign in; admin access is decided separately by role.
      setAuthUser(user);
    });
    // Surface errors from a Google redirect attempt after the browser returns to the site.
    void getRedirectResult(auth).catch(error => {
      const code = typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code || '')
        : '';
      setAuthError('Google लॉगिन पूरा नहीं हुआ (' + (code || 'redirect-error') + ')। Firebase Authentication में Google provider और Authorized domains जाँचें।');
    });
    return unsubscribe;
  }, []);
  const loginAsSuperAdmin = async () => {
    if (!auth) return;
    setAuthError('');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      const code = typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code || '')
        : '';
      // If the browser closes/blocks the popup, retry with a full-page redirect.
      if (['auth/popup-closed-by-user', 'auth/popup-blocked', 'auth/cancelled-popup-request'].includes(code)) {
        try {
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectError) {
          const redirectCode = typeof redirectError === 'object' && redirectError !== null && 'code' in redirectError
            ? String((redirectError as { code?: unknown }).code || '')
            : '';
          setAuthError('Google लॉगिन विफल (' + (redirectCode || 'redirect-error') + ')। Firebase Authentication → Settings → Authorized domains में इस वेबसाइट का domain जोड़ें।');
          return;
        }
      }
      setAuthError('Google लॉगिन विफल (' + (code || 'unknown-error') + ')। Firebase Authentication में Google provider और Authorized domains जाँचें।');
    }
  };
  const filteredNgos = useMemo(() => liveNgos.filter(n => `${n.name} ${n.type} ${n.city}`.toLowerCase().includes(query.toLowerCase())), [liveNgos, query]);
  const totalDonations = liveTransactions.filter(row => String(row.type || '').toUpperCase() === 'DONATION').reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
  const totalExpenses = liveTransactions.filter(row => String(row.type || '').toUpperCase() === 'EXPENSE').reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
  const activeEvents = liveEvents.filter(row => !['CANCELLED', 'COMPLETED'].includes(String(row.status || '').toUpperCase())).length;
  const recentItems: Array<DashboardRecord & { kind: string; when: Date | null }> = [
    ...liveTransactions.map(row => ({ ...row, kind: 'transaction', when: row.createdAt?.toDate?.() || (row.date ? new Date(String(row.date)) : null) })),
    ...liveMembers.map(row => ({ ...row, kind: 'member', when: row.createdAt?.toDate?.() || null })),
    ...liveEvents.map(row => ({ ...row, kind: 'event', when: row.createdAt?.toDate?.() || (row.date ? new Date(String(row.date)) : null) })),
    ...liveDocuments.map(row => ({ ...row, kind: 'document', when: row.createdAt?.toDate?.() || null })),
  ].sort((a, b) => (b.when?.getTime?.() || 0) - (a.when?.getTime?.() || 0)).slice(0, 5);
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 3800); };
  const chooseSection = (id: Section) => { setSection(id === 'finance' && isSuperAdmin(authUser) ? 'overview' : id); setMobileMenu(false); };
  const visibleNav = isSuperAdmin(authUser) ? nav.filter(item => item.id !== 'finance') : nav;
  const submitRegistration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!authUser || !authUser.email || !firebaseConfigured) { notify(language === 'hi' ? 'लॉगिन या Firebase सेटअप जाँचें।' : 'Check sign-in and Firebase configuration.'); return; }
    try {
      const ref = await addDoc(collection(db, 'ngoRegistrations'), {
        name: form.name.trim(), contactName: form.contact.trim(), email: authUser.email,
        phone: form.phone.trim(), state: form.state, district: form.district.trim(), mission: form.mission.trim(), imageData: ngoImageData,
        planId: form.planId || subscriptionPlans.find(p => p.active)?.id || '',
        subscriptionPlan: subscriptionPlans.find(p => p.id === (form.planId || subscriptionPlans.find(p => p.active)?.id))?.name || '',
        planPrice: subscriptionPlans.find(p => p.id === (form.planId || subscriptionPlans.find(p => p.active)?.id))?.price || 0,
        planDurationDays: subscriptionPlans.find(p => p.id === (form.planId || subscriptionPlans.find(p => p.active)?.id))?.durationDays || 0,
        paymentReference: '', status: 'PENDING_PAYMENT', paymentStatus: 'NOT_SUBMITTED', ownerUid: authUser.uid, createdAt: serverTimestamp(),
      });
      setPendingRegistrations(current => [{ id: ref.id, name: form.name.trim(), contactName: form.contact.trim(), email: authUser.email, phone: form.phone.trim(), state: form.state, mission: form.mission.trim(), planId: form.planId || subscriptionPlans.find(p => p.active)?.id || '', subscriptionPlan: subscriptionPlans.find(p => p.id === (form.planId || subscriptionPlans.find(p => p.active)?.id))?.name || '', planPrice: subscriptionPlans.find(p => p.id === (form.planId || subscriptionPlans.find(p => p.active)?.id))?.price || 0, planDurationDays: subscriptionPlans.find(p => p.id === (form.planId || subscriptionPlans.find(p => p.active)?.id))?.durationDays || 0, paymentReference: '', status: 'PENDING_PAYMENT', paymentStatus: 'NOT_SUBMITTED', ownerUid: authUser.uid }, ...current]);
      notify(language === 'hi' ? 'NGO रजिस्ट्रेशन Firebase में सेव हुआ। UPI भुगतान और सत्यापन के बाद ही सक्रिय होगा।' : 'NGO registration saved to Firebase. It activates only after payment and verification.');
      setShowRegistration(false);
      setForm({ name: '', contact: '', email: authUser.email, phone: '', state: '', district: '', mission: '', planId: '' });
      setNgoImageData('');
    } catch (error) {
      notify(error instanceof Error ? error.message : (language === 'hi' ? 'रजिस्ट्रेशन सेव नहीं हुआ। Firestore Rules जाँचें।' : 'Registration failed. Check Firestore rules.'));
    }
  };
  useEffect(() => {
    if (!authUser || !isSuperAdmin(authUser) || section !== 'overview' || !firebaseConfigured) return;
    const unsubscribe = onSnapshot(collection(db, 'homepagePosts'), snapshot => {
      setHomepagePosts(snapshot.docs.map(item => ({ id: item.id, text: String(item.data().text || ''), textEn: String(item.data().textEn || ''), imageData: String(item.data().imageData || '') })));
    }, error => setHomepagePostMessage('पोस्ट लोड नहीं हुई: ' + error.message));
    return unsubscribe;
  }, [authUser, section]);
  const saveHomepagePost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!authUser || !isSuperAdmin(authUser) || !homepagePostText.trim() || !homepagePostTextEn.trim()) return;
    setHomepagePostBusy(true); setHomepagePostMessage('');
    try {
      await addDoc(collection(db, 'homepagePosts'), { text: homepagePostText.trim().slice(0, 3000), textEn: homepagePostTextEn.trim().slice(0, 3000), imageData: homepagePostImage, createdAt: serverTimestamp(), createdBy: authUser.email || '' });
      setHomepagePostText(''); setHomepagePostTextEn(''); setHomepagePostImage('');
      setHomepagePostMessage('पोस्ट होम पेज पर प्रकाशित हो गई।');
    } catch (error) { setHomepagePostMessage(error instanceof Error ? error.message : 'पोस्ट सेव नहीं हुई। Firestore Rules जाँचें।'); }
    finally { setHomepagePostBusy(false); }
  };
  const deleteHomepagePost = async (item: { id: string; text: string }) => {
    if (!authUser || !isSuperAdmin(authUser) || !window.confirm('यह पोस्ट होम पेज से हटाएँ?')) return;
    try { await deleteDoc(doc(db, 'homepagePosts', item.id)); setHomepagePostMessage('पोस्ट हटा दी गई।'); }
    catch (error) { setHomepagePostMessage(error instanceof Error ? error.message : 'पोस्ट हटाई नहीं जा सकी।'); }
  };
  const saveTickerMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!authUser || !isSuperAdmin(authUser) || !tickerDraft.trim()) { setTickerMessage('पहले सूचना का टेक्स्ट लिखें।'); return; }
    setTickerBusy(true);
    setTickerMessage('');
    try {
      const textValue = tickerDraft.trim().slice(0, 300);
      const ref = await addDoc(collection(db, 'publicTickerMessages'), { text: textValue, color: tickerColor, createdAt: serverTimestamp(), createdBy: authUser.email || '' });
      setTickerMessages(current => [...current, { id: ref.id, text: textValue, color: tickerColor }]);
      setTickerDraft('');
      setTickerMessage('सूचना वेबसाइट पर जोड़ दी गई।');
    } catch (error) { setTickerMessage(error instanceof Error ? error.message : 'सूचना सेव नहीं हुई। Firestore Rules जाँचें।'); }
    finally { setTickerBusy(false); }
  };
  const deleteTickerMessage = async (item: { id: string; text: string }) => {
    if (!authUser || !isSuperAdmin(authUser)) return;
    if (!window.confirm('यह सूचना वेबसाइट से हटाएँ?')) return;
    try {
      await deleteDoc(doc(db, 'publicTickerMessages', item.id));
      setTickerMessages(current => current.filter(row => row.id !== item.id));
      setTickerMessage('सूचना हटा दी गई।');
    } catch (error) { setTickerMessage(error instanceof Error ? error.message : 'सूचना हटाई नहीं जा सकी।'); }
  };
  const pageTitle = nav.find(item => item.id === section)?.key ?? 'overview';

  if (window.location.pathname === '/csr-register') return <CsrRegistrationPage language={language} setLanguage={setLanguage} />;
  if (window.location.pathname === '/csr-funding-for-ngos') return <CsrFundingArticlePage language={language} setLanguage={setLanguage} />;
  if (window.location.pathname.startsWith('/privacy-policy')) return <PrivacyPolicyPage language={language} setLanguage={setLanguage} />;
  if (window.location.pathname === '/about') return <PublicInfoPage language={language} setLanguage={setLanguage} page="about" />;
  if (window.location.pathname === '/features') return <PublicInfoPage language={language} setLanguage={setLanguage} page="features" />;
  if (window.location.pathname === '/contact') return <PublicInfoPage language={language} setLanguage={setLanguage} page="contact" />;
  if (window.location.pathname === '/services') return <PublicInfoPage language={language} setLanguage={setLanguage} page="services" />;
  if (window.location.pathname === '/terms-of-use' || window.location.pathname === '/terms') return <PublicInfoPage language={language} setLanguage={setLanguage} page="terms" />;
  if (window.location.pathname === '/disclaimer') return <PublicInfoPage language={language} setLanguage={setLanguage} page="disclaimer" />;
  if (window.location.pathname.startsWith('/member-verify')) return <MemberVerifyPage />;
  if (window.location.pathname.startsWith('/ngo-workspace')) {
    if (authUser) return <NgoWorkspacePortal authUser={authUser} language={language} />;
    return <main className="member-portal"><section className="member-portal-hero"><span>ALL NGO CONNECT</span><h1>{language === 'hi' ? 'NGO Admin लॉगिन' : 'NGO Admin sign in'}</h1><p>{language === 'hi' ? 'अपने NGO के owner Google खाते से लॉगिन करें।' : 'Sign in with the Google account that owns your NGO.'}</p><button className="primary-button" onClick={() => void loginAsSuperAdmin()} disabled={!firebaseConfigured}><Globe2 size={17}/> {language === 'hi' ? 'Google से लॉगिन करें' : 'Continue with Google'}</button>{authError && <p className="member-notice" role="alert">{authError}</p>}</section></main>;
  }
  const publicNgoMatch = window.location.pathname.match(/^\/ngo\/([^/]+)\/?$/);
  if (publicNgoMatch) return <PublicNgoSite language={language} setLanguage={setLanguage} ngoId={decodeURIComponent(publicNgoMatch[1])} authUser={authUser} onLogin={loginAsSuperAdmin} />;
  if (window.location.pathname.startsWith('/national-trust-directory')) return <PublicOfficialDirectory language={language} setLanguage={setLanguage} />;
  if (window.location.pathname.startsWith('/official-ngo-list') || window.location.pathname.startsWith('/ngo-list')) return <PublicNgoList language={language} setLanguage={setLanguage} />;
  if (window.location.pathname.startsWith('/members')) return <MemberIDPortal authUser={authUser} onLogin={loginAsSuperAdmin} language={language} />;
  // The /ngo-admin link is for NGO owners. Platform Super Admins should land on the platform dashboard instead.
  if (window.location.pathname.startsWith('/ngo-admin') && !isSuperAdmin(authUser)) {
    if (authUser) return <NgoAdminPortal authUser={authUser} language={language} />;
    return <main className="member-portal">
      <header className="member-portal-header"><a className="member-brand" href="/">All NGO Connect</a><a className="outline-button" href="/">होम</a></header>
      <section className="member-portal-hero"><span>NGO ADMIN</span><h1>{language === 'hi' ? 'NGO Admin लॉगिन' : 'NGO Admin sign in'}</h1><p>{language === 'hi' ? 'अपने NGO के मालिक वाले Google खाते से लॉगिन करें।' : 'Sign in with the Google account that owns your NGO.'}</p>
        <button className="primary-button" onClick={() => void loginAsSuperAdmin()} disabled={!firebaseConfigured}><Globe2 size={17}/> {language === 'hi' ? 'Google से लॉगिन करें' : 'Continue with Google'}</button>
        {authError && <p className="member-notice" role="alert">{authError}</p>}
      </section>
    </main>;
  }
  if (!authUser || !isSuperAdmin(authUser)) return <PublicHome language={language} setLanguage={setLanguage} authUser={authUser} onLogin={loginAsSuperAdmin} onLogout={() => { if (auth) void signOut(auth); }} authError={authError} />;
  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Leaf size={22} strokeWidth={2.4} /></div><div><div className="brand-name">All NGO Connect</div><div className="brand-caption">{t.tagline}</div></div><button className="icon-button close-menu" onClick={() => setMobileMenu(false)} aria-label="Close menu"><X size={19}/></button></div>
      <div className="workspace-label">{t.platform}</div>
      <nav className="side-nav">{visibleNav.map(item => <button key={item.id} className={`nav-item ${section === item.id ? 'nav-active' : ''}`} onClick={() => chooseSection(item.id)}><item.icon size={19}/><span>{t[item.key]}</span>{item.id === 'subscriptions' && <span className="nav-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={19}/></div><div><strong>{language === 'hi' ? 'मदद चाहिए?' : 'Need a hand?'}</strong><p>{language === 'hi' ? 'सेटअप गाइड देखें' : 'Explore the setup guide'}</p></div><ChevronDown size={15}/></div><div className="profile-row"><div className="avatar avatar-admin">NC</div><div className="profile-info"><strong>{language === 'hi' ? 'प्लेटफ़ॉर्म एडमिन' : 'Platform Admin'}</strong><span>{authUser?.email ?? 'Firebase connected'}</span></div></div></div>
    </aside>
    {mobileMenu && <button className="mobile-scrim" onClick={() => setMobileMenu(false)} aria-label="Close navigation"/>}
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="icon-button menu-button" onClick={() => setMobileMenu(true)} aria-label="Open menu"><Menu size={21}/></button><div className="breadcrumb">{t.dashboard}<span>/</span><strong>{t[pageTitle]}</strong></div></div><div className="topbar-actions"><label className="search-box"><Search size={17}/><input placeholder={t.search} value={query} onChange={e => setQuery(e.target.value)} aria-label={t.search}/><kbd>⌘ K</kbd></label><button className="language-button" onClick={() => setLanguage(language === 'hi' ? 'en' : 'hi')}><Globe2 size={17}/>{language === 'hi' ? 'हिन्दी' : 'English'}<ChevronDown size={14}/></button><button className="notification-button" aria-label="Notifications" onClick={() => notify(language === 'hi' ? 'अभी कोई नई सूचना नहीं है।' : 'No new notifications yet.')}><Bell size={19}/><span/></button><button className="outline-button topbar-logout" onClick={() => { if (auth) void signOut(auth); }}><LogOut size={16}/>{language === 'hi' ? 'लॉगआउट' : 'Sign out'}</button></div></header>
      <div className="page-content">
        <div className="eyebrow"><span className="eyebrow-dot"/>{language === 'hi' ? 'लाइव Firebase डेटा' : 'Live Firebase data'}<span className="eyebrow-line"/></div>
        <section className="welcome-row"><div><h1>{section === 'overview' ? t.welcome : t[pageTitle]}</h1><p>{section === 'overview' ? t.intro : t.activityText}</p></div><button className="primary-button" onClick={() => setShowRegistration(true)}><Plus size={18}/>{t.register}</button></section>
        {!firebaseConfigured && <div className="setup-banner"><div className="setup-icon"><ShieldCheck size={20}/></div><div className="setup-copy"><strong>{t.setup}</strong><p>{t.setupText}</p></div><a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer">{t.seeSetup}<ArrowUpRight size={15}/></a></div>}
        {section === 'subscriptions' && <><section className="panel directory-panel">
          <div className="panel-heading"><div><h3>सब्सक्रिप्शन प्लान सेटिंग</h3><p>फीस और वैधता आप तय करें। केवल सक्रिय प्लान नए रजिस्ट्रेशन में दिखेंगे।</p></div><button type="button" className="outline-button" onClick={() => setPlanForm({ id: '', name: '', price: '300', durationDays: '30', description: '', active: true })}>नया प्लान</button></div>
          <form className="qr-admin-form" onSubmit={saveSubscriptionPlan}>
            <label>प्लान का नाम *<input required maxLength={80} value={planForm.name} onChange={e => setPlanForm({...planForm, name:e.target.value})} placeholder="जैसे Basic, Standard, Premium"/></label>
            <div className="form-two-col"><label>फीस (₹) *<input required type="number" min="1" step="1" value={planForm.price} onChange={e => setPlanForm({...planForm, price:e.target.value})}/></label><label>वैधता (दिन) *<input required type="number" min="1" max="3650" step="1" value={planForm.durationDays} onChange={e => setPlanForm({...planForm, durationDays:e.target.value})}/></label></div>
            <label>प्लान की जानकारी<textarea rows={2} maxLength={500} value={planForm.description} onChange={e => setPlanForm({...planForm, description:e.target.value})} placeholder="इस प्लान में क्या सुविधाएँ मिलेंगी?"/></label>
            <label><input type="checkbox" checked={planForm.active} onChange={e => setPlanForm({...planForm, active:e.target.checked})}/> नए NGO रजिस्ट्रेशन के लिए सक्रिय</label>
            {planMessage && <p role="status" className="qr-save-message">{planMessage}</p>}
            <div className="modal-actions"><button className="primary-button" type="submit" disabled={planSaveBusy}>{planSaveBusy ? 'सेव हो रहा है…' : planForm.id ? 'प्लान अपडेट करें' : 'प्लान बनाएँ'}</button>{planForm.id && <button type="button" className="outline-button" onClick={() => setPlanForm({ id: '', name: '', price: '300', durationDays: '30', description: '', active: true })}>रद्द करें</button>}</div>
          </form>
          {subscriptionPlans.length === 0 ? <div className="empty-state">अभी कोई प्लान नहीं है। पहला प्लान बनाएँ।</div> : <div className="ngo-table-wrap"><table className="ngo-table"><thead><tr><th>प्लान</th><th>फीस</th><th>वैधता</th><th>स्थिति</th><th>कार्रवाई</th></tr></thead><tbody>{subscriptionPlans.map(plan => <tr key={plan.id}><td><strong>{plan.name}</strong><br/><span className="table-muted">{plan.description}</span></td><td>₹{plan.price.toLocaleString('en-IN')}</td><td>{plan.durationDays} दिन</td><td><span className={`status-pill ${plan.active ? 'pill-active' : 'pill-pending'}`}>{plan.active ? 'ACTIVE' : 'INACTIVE'}</span></td><td><button type="button" className="outline-button" onClick={() => setPlanForm({ id: plan.id, name: plan.name, price: String(plan.price), durationDays: String(plan.durationDays), description: plan.description, active: plan.active })}>बदलें</button> <button type="button" className="outline-button" onClick={() => void toggleSubscriptionPlan(plan)}>{plan.active ? 'बंद करें' : 'सक्रिय करें'}</button></td></tr>)}</tbody></table></div>}
        </section><section className="panel directory-panel payment-qr-admin"><div className="panel-heading"><div><h3>UPI QR इमेज सेटिंग</h3><p>यह QR NGO रजिस्ट्रेशन फ़ॉर्म में सभी यूज़र को दिखेगा।</p></div></div><form onSubmit={savePaymentQr} className="qr-admin-form"><label>QR कोड इमेज अपलोड करें (JPG / PNG / WebP, अधिकतम 500 KB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => handleQrFile(e.target.files?.[0])}/></label>{adminQrImage && <img className="admin-qr-preview" src={adminQrImage} alt="UPI QR preview"/>}{qrSaveMessage && <p role="status" className="qr-save-message">{qrSaveMessage}</p>}<button className="primary-button" type="submit" disabled={qrSaveBusy || !adminQrImage}>{qrSaveBusy ? 'सेव हो रहा है…' : 'QR इमेज सेव करें'}</button></form></section><section className="panel directory-panel"><div className="panel-heading"><div><h3>NGO रजिस्ट्रेशन और भुगतान जाँच</h3><p>UTR को बैंक/UPI रिकॉर्ड से मिलाने के बाद ही Activate करें।</p></div><span className="status-pill pill-pending">{pendingRegistrations.filter(item => item.status === 'PENDING_PAYMENT').length} Pending</span></div>{registrationLoadError && <p role="alert">{registrationLoadError}</p>}{pendingRegistrations.length === 0 ? <div className="empty-state">अभी कोई रजिस्ट्रेशन नहीं मिला। Firebase में rules प्रकाशित करें और नए रजिस्ट्रेशन आने दें।</div> : <div className="ngo-table-wrap"><table className="ngo-table"><thead><tr><th>NGO</th><th>संपर्क</th><th>प्लान</th><th>UTR / स्थिति</th><th>कार्रवाई</th></tr></thead><tbody>{pendingRegistrations.map(item => <tr key={item.id}><td><strong>{String(item.name || 'नाम नहीं')}</strong><br/><span className="table-muted">जिला: {String(item.district || 'नहीं दिया')} · राज्य: {String(item.state || 'नहीं दिया')}</span><br/><span className="table-muted">उद्देश्य: {String(item.mission || 'नहीं दिया')}</span></td><td>{String(item.contactName || 'नहीं दिया')}<br/><span className="table-muted">{String(item.email || 'ईमेल नहीं दिया')} · {String(item.phone || 'फोन नहीं दिया')}</span></td><td>{String(item.subscriptionPlan || '')}<br/><span className="table-muted">₹{Number(item.planPrice || 0).toLocaleString('en-IN')} / {Number(item.planDurationDays || 0)} दिन</span></td><td>{String(item.paymentReference || t.utrMissing)}<br/><span className="table-muted">{String(item.paymentStatus || item.status || '')}</span>{typeof item.paymentProofData === 'string' && item.paymentProofData.startsWith('data:image/') ? <div style={{ marginTop: 8 }}><a href={item.paymentProofData} target="_blank" rel="noreferrer" style={{ display: 'inline-block' }}><img src={item.paymentProofData} alt="भुगतान का स्क्रीनशॉट" loading="lazy" style={{ display: 'block', maxWidth: 150, maxHeight: 110, objectFit: 'contain', border: '1px solid #cbd5e1', borderRadius: 8, background: '#fff' }} /></a><small className="table-muted">स्क्रीनशॉट खोलने के लिए इमेज पर क्लिक करें</small></div> : <small className="table-muted" style={{ display: 'block', marginTop: 6 }}>स्क्रीनशॉट नहीं दिया गया</small>}</td><td>{item.status === 'PENDING_PAYMENT' ? <button className="primary-button" disabled={approvalBusyId === item.id} onClick={() => void approveRegistration(item)}>{approvalBusyId === item.id ? 'जाँच…' : 'भुगतान सत्यापित कर Activate'}</button> : <span className="status-pill pill-active">LIVE / VERIFIED</span>}</td></tr>)}</tbody></table></div>}</section></>}
        {section === 'overview' && <>
          {dashboardError && <div className="setup-banner" role="alert"><div className="setup-icon"><ShieldCheck size={20}/></div><div className="setup-copy"><strong>{t.firebaseLoadError}</strong><p>{dashboardError}</p></div></div>}
          {dashboardLoading && <div className="empty-state">Firebase से असली डेटा लोड हो रहा है…</div>}
          <section className="ticker-admin-panel" style={{ marginBottom: 22 }}>
            <div className="ticker-admin-heading"><div><span className="modal-eyebrow">HOMEPAGE POSTS</span><h2>{t.homePostsTitle}</h2><p>{t.homePostsHelp}</p></div></div>
            <form className="ticker-admin-form" onSubmit={saveHomepagePost} style={{ display: 'grid', gap: 12 }}>
              <label>{t.postText} (हिन्दी)<textarea value={homepagePostText} onChange={event => setHomepagePostText(event.target.value)} maxLength={3000} rows={4} placeholder={t.postPlaceholder} required /></label>
              <label>{t.postText} (English)<textarea value={homepagePostTextEn} onChange={event => setHomepagePostTextEn(event.target.value)} maxLength={3000} rows={4} placeholder="Write the English version of this post…" required /></label>
              <label>{t.addImage}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async event => { const file = event.currentTarget.files?.[0]; if (!file) return; try { setHomepagePostImage(await compressDashboardImage(file, 150000)); setHomepagePostMessage(copy[language].imageReady); } catch (error) { setHomepagePostMessage(error instanceof Error ? error.message : copy[language].imageNotReady); } }} /></label>
              {homepagePostImage && <img src={homepagePostImage} alt={t.postPreview} style={{ maxWidth: 320, maxHeight: 220, objectFit: 'contain', borderRadius: 12, background: '#fff' }} />}
              <button type="submit" className="primary-button" disabled={homepagePostBusy || !homepagePostText.trim() || !homepagePostTextEn.trim()}>{homepagePostBusy ? t.posting : t.publishPost} <Plus size={16}/></button>
            </form>
            {homepagePostMessage && <p className="ticker-admin-message" role="status">{homepagePostMessage}</p>}
            <div className="ticker-admin-list">{homepagePosts.length ? homepagePosts.map(item => <div className="ticker-admin-row" key={item.id}><p>{language === 'hi' ? item.text : (item.textEn || 'English version not added yet.')}</p>{item.imageData && <img src={item.imageData} alt="" style={{ width: 70, height: 50, objectFit: 'cover', borderRadius: 8 }} />}<button type="button" className="icon-button" onClick={() => void deleteHomepagePost(item)} aria-label={t.deletePost}><Trash2 size={17}/></button></div>) : <p className="ticker-admin-empty">अभी कोई होम पेज पोस्ट नहीं है।</p>}</div>
          </section>
          <section className="ticker-admin-panel">
            <div className="ticker-admin-heading"><div><span className="modal-eyebrow">HOMEPAGE MESSAGE BAR</span><h2>{t.messageBarTitle}</h2><p>{t.messageBarHelp}</p></div></div>
            <form className="ticker-admin-form" onSubmit={saveTickerMessage}>
              <label>{t.messageText}<input value={tickerDraft} onChange={event => setTickerDraft(event.target.value)} maxLength={300} placeholder={t.messagePlaceholder} required /></label>
              <label>{t.color}<select value={tickerColor} onChange={event => setTickerColor(event.target.value)}><option value="rainbow">{t.rainbow}</option><option value="blue">{t.blue}</option><option value="green">{t.green}</option><option value="orange">{t.orange}</option><option value="purple">{t.purple}</option></select></label>
              <button type="submit" className="primary-button" disabled={tickerBusy || !tickerDraft.trim()}>{tickerBusy ? t.saving : t.addText} <Plus size={16}/></button>
            </form>
            {tickerMessage && <p className="ticker-admin-message" role="status">{tickerMessage}</p>}
            <div className="ticker-admin-list">{tickerMessages.length ? tickerMessages.map(item => <div className="ticker-admin-row" key={item.id}><span className={'ticker-admin-swatch ticker-tone-' + item.color}/><p>{item.text}</p><button type="button" className="icon-button" onClick={() => void deleteTickerMessage(item)} aria-label="सूचना हटाएँ"><Trash2 size={17}/></button></div>) : <p className="ticker-admin-empty">अभी कोई स्क्रॉलिंग सूचना नहीं है।</p>}</div>
          </section>
          <section className="stats-grid"><article className="stat-card"><div className="stat-top"><span>{t.totalDonations}</span><span className="stat-icon icon-green"><HandCoins size={19}/></span></div><div className="stat-number">₹{totalDonations.toLocaleString('en-IN')}</div><div className="stat-foot"><span className="trend neutral">{liveTransactions.filter(row => String(row.type || '').toUpperCase() === 'DONATION').length}</span><span>{t.donationRecords}</span></div></article><article className="stat-card"><div className="stat-top"><span>{t.expenses}</span><span className="stat-icon icon-orange"><Wallet size={19}/></span></div><div className="stat-number">₹{totalExpenses.toLocaleString('en-IN')}</div><div className="stat-foot"><span className="trend neutral">{liveTransactions.filter(row => String(row.type || '').toUpperCase() === 'EXPENSE').length}</span><span>{t.expenseRecords}</span></div></article><article className="stat-card"><div className="stat-top"><span>{t.memberList}</span><span className="stat-icon icon-purple"><Users size={19}/></span></div><div className="stat-number" style={{fontSize: '1.1rem'}}>{t.private}</div><div className="stat-foot"><span>{t.forNgoAdmin}</span></div></article><article className="stat-card"><div className="stat-top"><span>{t.programs}</span><span className="stat-icon icon-blue"><CalendarDays size={19}/></span></div><div className="stat-number">{liveEvents.length}</div><div className="stat-foot"><span className="trend neutral">{activeEvents} {t.active.toLowerCase()}</span><span>{t.month}</span></div></article></section>
          <section className="content-grid"><div className="panel activity-panel"><div className="panel-heading"><div><h3>{t.recent}</h3><p>{t.recentFirebase}</p></div><button className="text-button" onClick={() => chooseSection('finance')}>{t.viewAll}<ArrowUpRight size={15}/></button></div><div className="activity-list">{recentItems.length === 0 ? <div className="empty-state">{t.noData}</div> : recentItems.map(row => <div className="activity-item" key={row.kind + row.id}><div className={`activity-icon ${row.kind === 'transaction' ? 'activity-donation' : row.kind === 'member' ? 'activity-member' : row.kind === 'event' ? 'activity-event' : 'activity-doc'}`}>{row.kind === 'transaction' ? <HandCoins size={17}/> : row.kind === 'member' ? <Users size={17}/> : row.kind === 'event' ? <CalendarDays size={17}/> : <FileBadge size={17}/>}</div><div className="activity-description"><strong>{String(row.name || row.title || row.category || (row.kind === 'transaction' ? row.type : row.kind === 'member' ? (language === 'hi' ? 'नया सदस्य' : 'Member record') : 'Record'))}</strong><span>{String(row.ngoName || liveNgos.find(n => n.id === row.ngoId)?.name || 'NGO')} · {row.when && !Number.isNaN(row.when.getTime()) ? row.when.toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN') : (language === 'hi' ? 'तारीख उपलब्ध नहीं' : 'Date unavailable')}</span></div><div className="activity-amount">{row.kind === 'transaction' ? (String(row.type).toUpperCase() === 'DONATION' ? '+' : '−') + '₹' + (Number(row.amount) || 0).toLocaleString('en-IN') : String(row.status || '')}</div></div>)}</div></div>
          <div className="panel quick-panel"><div className="panel-heading"><div><h3>{t.quick}</h3><p>{t.getMoving}</p></div><div className="panel-heading-icon"><ClipboardList size={18}/></div></div><div className="quick-actions"><button onClick={() => setShowRegistration(true)}><span className="quick-icon quick-green"><HeartHandshake size={19}/></span><span><b>{t.register}</b><small>{t.addOrganization}</small></span><Plus size={16}/></button><button onClick={() => { window.location.href = '/ngo-workspace'; }}><span className="quick-icon quick-purple"><Users size={19}/></span><span><b>{t.addMember}</b><small>{t.growTeam}</small></span><Plus size={16}/></button><button onClick={() => chooseSection('finance')}><span className="quick-icon quick-yellow"><HandCoins size={19}/></span><span><b>{t.recordDonation}</b><small>{t.trackContributions}</small></span><Plus size={16}/></button><button onClick={() => chooseSection('events')}><span className="quick-icon quick-blue"><CalendarDays size={19}/></span><span><b>{t.createEvent}</b><small>{t.planNext}</small></span><Plus size={16}/></button></div></div></section>
          <section className="panel directory-panel"><div className="panel-heading"><div><h3>{t.directory}</h3><p>{t.organizationsFirebase}</p></div><button className="text-button" onClick={() => chooseSection('ngos')}>{t.viewAll}<ArrowUpRight size={15}/></button></div><div className="ngo-table-wrap"><table className="ngo-table"><thead><tr><th>{t.organization}</th><th>{t.location}</th><th>{t.memberListColumn}</th><th>{t.status}</th><th/></tr></thead><tbody>{filteredNgos.slice(0,3).map(ngo => <tr key={ngo.id}><td><div className="ngo-name-cell"><div className="ngo-logo mint">{ngo.imageData ? <img src={ngo.imageData} alt={`${ngo.name} logo`} loading="lazy"/> : ngo.name.slice(0,2).toUpperCase()}</div><div><strong>{ngo.name}</strong><span>{ngo.type}</span></div></div></td><td className="table-muted">{ngo.city}</td><td><span className="table-muted">{language === 'hi' ? 'निजी' : 'Private'}</span></td><td><span className={`status-pill ${['LIVE','ACTIVE','APPROVED'].includes(ngo.status.toUpperCase()) ? 'pill-active' : 'pill-pending'}`}><i/>{ngo.status}</span></td><td><button className="small-icon-button" aria-label={`Open ${ngo.name}`} onClick={() => { window.location.href = '/ngo-workspace'; }}><ArrowUpRight size={16}/></button></td></tr>)}</tbody></table>{filteredNgos.length === 0 && <div className="empty-state">{t.noData}</div>}</div></section>
        </>}
        {section !== 'overview' && <section className="section-view"><div className="section-intro"><div className="section-icon"><>{nav.find(n => n.id === section)?.icon && (() => { const Icon = nav.find(n => n.id === section)!.icon; return <Icon size={26}/>; })()}</></div><div><h2>{t[pageTitle]}</h2><p>{section === 'subscriptions' ? t.subscriptionStatus : (t.listFirebase)}</p></div></div>
          {dashboardError && <div className="empty-state" role="alert">{dashboardError}</div>}
          {section === 'ngos' && <div className="ngo-cards">{filteredNgos.map(ngo => <article className="ngo-card" key={ngo.id} role="button" tabIndex={0} aria-label={`NGO details: ${ngo.name}`} onClick={() => void openNgoDetails(ngo.id)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); void openNgoDetails(ngo.id); } }}><div className="ngo-logo large mint">{ngo.imageData ? <img src={ngo.imageData} alt={`${ngo.name} logo`} loading="lazy"/> : ngo.name.slice(0,2).toUpperCase()}</div><span className={`status-pill ${['LIVE','ACTIVE','APPROVED'].includes(ngo.status.toUpperCase()) ? 'pill-active' : 'pill-pending'}`}><i/>{ngo.status}</span><h3>{ngo.name}</h3><p>{ngo.type}</p><div className="ngo-card-meta"><span>{t.privateMembers}</span><span>{ngo.city}</span></div></article>)}{filteredNgos.length === 0 && <div className="empty-panel">
            {query.trim() ? <>
              <strong>{t.noNgoFound}</strong>
              <p>{language === 'hi' ? 'दूसरा नाम खोजें या खोज साफ़ करें।' : 'Try another name or clear the search.'}</p>
              <button className="outline-button" onClick={() => setQuery('')}>{t.clearSearch}</button>
            </> : <>
              <strong>{t.noActiveNgo}</strong>
              <p>{t.emptyNgoHelp}</p>
              <div className="empty-panel-actions">
                <button className="primary-button" onClick={() => setShowRegistration(true)}><Plus size={16}/>{language === 'hi' ? 'NGO रजिस्टर करें' : 'Register an NGO'}</button>
                <button className="outline-button" onClick={() => chooseSection('subscriptions')}>{t.reviewPayments}</button>
              </div>
            </>}
          </div>}</div>}

          {section === 'finance' && !isSuperAdmin(authUser) && <section className="panel directory-panel"><div className="panel-heading"><h3>{t.totalDonations}: ₹{totalDonations.toLocaleString('en-IN')} · {t.expenses}: ₹{totalExpenses.toLocaleString('en-IN')}</h3><button className="primary-button" onClick={() => { window.location.href = '/ngo-workspace'; }}>{t.openFinance}</button></div>{liveTransactions.length === 0 ? <div className="empty-state">{t.noData}</div> : <div className="ngo-table-wrap"><table className="ngo-table"><thead><tr><th>{t.type}</th><th>{t.ngo}</th><th>{t.amount}</th><th>{t.category}</th><th>{t.date}</th><th>{t.details}</th></tr></thead><tbody>{liveTransactions.map(row => <tr key={row.id}><td>{String(row.type || '—')}</td><td>{liveNgos.find(n => n.id === row.ngoId)?.name || '—'}</td><td>₹{(Number(row.amount)||0).toLocaleString('en-IN')}</td><td>{String(row.category || '—')}</td><td>{String(row.date || '—')}</td><td>{String(row.note || row.donor || '—')}</td></tr>)}</tbody></table></div>}</section>}
          {section === 'events' && <section className="panel directory-panel"><div className="panel-heading"><h3>{t.programs} · {liveEvents.length}</h3><button className="primary-button" onClick={() => { window.location.href = '/ngo-workspace'; }}>{t.openEvents}</button></div>{liveEvents.length === 0 ? <div className="empty-state">{t.noData}</div> : <div className="ngo-table-wrap"><table className="ngo-table"><thead><tr><th>{t.event}</th><th>{t.ngo}</th><th>{t.date}</th><th>{t.place}</th><th>{t.statusLabel}</th></tr></thead><tbody>{liveEvents.map(row => <tr key={row.id}><td>{String(row.title || '—')}</td><td>{liveNgos.find(n => n.id === row.ngoId)?.name || '—'}</td><td>{String(row.date || '—')}</td><td>{String(row.location || '—')}</td><td>{String(row.status || '—')}</td></tr>)}</tbody></table></div>}</section>}
          {section === 'documents' && <section className="panel directory-panel"><div className="panel-heading"><h3>{t.documents} · {liveDocuments.length}</h3><button className="primary-button" onClick={() => { window.location.href = '/ngo-workspace'; }}>{t.openDocuments}</button></div>{liveDocuments.length === 0 ? <div className="empty-state">{t.noData}</div> : <div className="ngo-table-wrap"><table className="ngo-table"><thead><tr><th>{t.title}</th><th>{t.ngo}</th><th>{t.type}</th><th>{t.link}</th></tr></thead><tbody>{liveDocuments.map(row => <tr key={row.id}><td>{String(row.title || '—')}</td><td>{liveNgos.find(n => n.id === row.ngoId)?.name || '—'}</td><td>{String(row.type || '—')}</td><td>{row.url ? <a href={String(row.url)} target="_blank" rel="noreferrer">{t.open}</a> : '—'}</td></tr>)}</tbody></table></div>}</section>}
          
{section === 'subscriptions' && <section className="panel directory-panel"><div className="panel-heading"><h3>{t.registrationPayment} · {pendingRegistrations.length}</h3><p>{t.verifyUtr}</p></div>{registrationLoadError && <div className="empty-state" role="alert">{registrationLoadError}</div>}{pendingRegistrations.length === 0 ? <div className="empty-state">{registrationLoadError || t.noData}</div> : <div className="ngo-table-wrap"><table className="ngo-table"><thead><tr><th>NGO</th><th>{t.email}</th><th>{t.plan}</th><th>{t.payment}</th><th>{t.statusLabel}</th><th>{t.action}</th></tr></thead><tbody>{[...pendingRegistrations].sort((a, b) => (a.status === 'PENDING_PAYMENT' ? 0 : 1) - (b.status === 'PENDING_PAYMENT' ? 0 : 1)).map(row => <tr key={row.id}><td>{String(row.name || '—')}<small style={{display:'block'}}>{String(row.phone || '—')} · {String(row.district || row.state || '—')}</small></td><td>{String(row.email || '—')}</td><td>{String(row.subscriptionPlan || '—')}<small style={{display:'block'}}>₹{Number(row.planPrice || 0).toLocaleString('en-IN')} / {Number(row.planDurationDays || 0)} {t.days}</small></td><td>{String(row.paymentStatus || '—')}<small style={{display:'block',overflowWrap:'anywhere'}}>{String(row.paymentReference || 'UTR नहीं दिया')}</small></td><td>{String(row.status || '—')}</td><td><div style={{display:'flex',flexWrap:'wrap',gap:8,minWidth:190}}>{row.status === 'PENDING_PAYMENT' && <><button type="button" className="outline-button" disabled={approvalBusyId === row.id} onClick={() => void submitRegistrationUtr(row)}>{row.paymentReference ? t.changeUtr : t.enterUtr}</button><button type="button" className="primary-button" disabled={approvalBusyId === row.id || !String(row.paymentReference || '').trim()} onClick={() => void approveRegistration(row)}>{approvalBusyId === row.id ? t.processing : t.verifyLive}</button><button type="button" className="outline-button" disabled={approvalBusyId === row.id} onClick={() => void rejectRegistration(row)}>Reject</button></>}{row.status === 'ACTIVE' && <span>{t.paymentVerified}</span>}{row.status === 'REJECTED' && <span>{t.rejected}</span>}</div></td></tr>)}</tbody></table></div>}</section>}
        </section>}
        <footer className="page-footer"><span>© 2026 All NGO Connect · {t.footer}</span><span><span className="footer-status"/> {dashboardLoading ? (language === 'hi' ? 'डेटा लोड हो रहा है' : 'Loading data') : dashboardError ? (language === 'hi' ? 'डेटा त्रुटि' : 'Data error') : (language === 'hi' ? 'Firebase से जुड़ा' : 'Connected to Firebase')}</span></footer>
      </div>
    </main>
    {showRegistration && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setShowRegistration(false); }}><section className="registration-modal" role="dialog" aria-modal="true" aria-labelledby="registration-title"><div className="modal-heading"><div><span className="modal-eyebrow">ALL NGO CONNECT</span><h2 id="registration-title">{t.registerTitle}</h2><p>{t.registrationNote}</p></div><button className="icon-button" onClick={() => setShowRegistration(false)} aria-label={t.cancel}><X size={20}/></button></div><form onSubmit={submitRegistration}><label>{language === 'hi' ? 'सब्सक्रिप्शन प्लान' : 'Subscription plan'}<select required value={form.planId || subscriptionPlans.find(p => p.active)?.id || ''} onChange={e => setForm({...form, planId:e.target.value})}><option value="">{language === 'hi' ? 'प्लान चुनें' : 'Choose a plan'}</option>{subscriptionPlans.filter(p => p.active).map(plan => <option key={plan.id} value={plan.id}>{plan.name} — ₹{plan.price} / {plan.durationDays} दिन</option>)}</select></label><label>{t.orgName} *<input required value={form.name} onChange={e => setForm({...form, name:e.target.value})} placeholder={language === 'hi' ? 'जैसे: उम्मीद फाउंडेशन' : 'e.g. Umeed Foundation'}/></label><div className="ngo-image-upload-field" style={{ border: '2px dashed #7c3aed', borderRadius: '12px', padding: '14px', margin: '10px 0', background: 'rgba(124,58,237,0.06)' }}><label style={{ display: 'block', fontWeight: 700, fontSize: '16px' }}>{language === 'hi' ? '📷 NGO का लोगो अपलोड करें (वैकल्पिक)' : '📷 Upload NGO logo (optional)'}<input type="file" accept="image/*,.jpg,.jpeg,.png,.webp" aria-label={language === 'hi' ? 'NGO की तस्वीर चुनें' : 'Choose NGO image'} onChange={async e => { const file = e.currentTarget.files?.[0]; if (!file) return; try { setNgoImageData(await compressDashboardImage(file)); } catch (error) { notify(error instanceof Error ? error.message : 'इमेज अपलोड नहीं हुई।'); } }} style={{ display: 'block', width: '100%', boxSizing: 'border-box', marginTop: '10px', padding: '12px', border: '1px solid #c4b5fd', borderRadius: '8px', background: '#fff', color: '#111827' }} /><small style={{ display: 'block', marginTop: '8px' }}>{language === 'hi' ? 'यहाँ क्लिक करके मोबाइल या कंप्यूटर से NGO का लोगो चुनें। चुनने के बाद लोगो नीचे और NGO कार्ड पर दिखाई देगा।' : 'Choose the NGO logo from your phone or computer. A preview will appear below and the logo will show on its NGO card.'}</small>{ngoImageData && <img src={ngoImageData} alt="NGO image preview" style={{ display: 'block', width: '100%', maxWidth: '260px', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: '12px', marginTop: '10px' }} />}</label></div><div className="form-two-col"><label>{t.contactName} *<input required value={form.contact} onChange={e => setForm({...form, contact:e.target.value})} placeholder={language === 'hi' ? 'पूरा नाम' : 'Full name'}/></label><label>{t.phone} *<input required type="tel" value={form.phone} onChange={e => setForm({...form, phone:e.target.value})} placeholder="+91"/></label></div><label>{t.email}<input type="email" value={authUser?.email || form.email} readOnly /></label><label>{t.state}<select value={form.state} onChange={e => setForm({...form, state:e.target.value})}><option value="">{language === 'hi' ? 'राज्य चुनें' : 'Select state'}</option>{INDIA_STATES_AND_UTS.map(s => <option key={s}>{s}</option>)}</select></label><label>{language === 'hi' ? 'जिला' : 'District'} *<input required value={form.district} onChange={e => setForm({...form, district:e.target.value})} placeholder={language === 'hi' ? 'जिले का नाम' : 'District name'}/></label><label>{t.mission}<textarea rows={3} value={form.mission} onChange={e => setForm({...form, mission:e.target.value})} placeholder={language === 'hi' ? 'आपकी संस्था किस क्षेत्र में काम करती है?' : 'What does your organization work on?'}/></label><div className="form-note"><ShieldCheck size={17}/><span>{t.registrationNote}</span></div><div className="modal-actions"><button type="button" className="outline-button" onClick={() => setShowRegistration(false)}>{t.cancel}</button><button type="submit" className="primary-button" disabled={!subscriptionPlans.some(p => p.active)}><CheckCircle2 size={17}/>{t.submit}</button></div></form></section></div>}
    {(selectedNgoDetails || selectedNgoLoading) && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !selectedNgoLoading) setSelectedNgoDetails(null); }}><section className="registration-modal" role="dialog" aria-modal="true" aria-labelledby="ngo-details-title"><div className="modal-heading"><div><span className="modal-eyebrow">ALL NGO CONNECT</span><h2 id="ngo-details-title">{String(selectedNgoDetails?.name || selectedNgoDetails?.ngoName || 'NGO जानकारी')}</h2><p>{language === 'hi' ? 'रजिस्ट्रेशन और संस्था की जानकारी' : 'Registration and organization details'}</p></div><button className="icon-button" onClick={() => setSelectedNgoDetails(null)} aria-label="Close details"><X size={20}/></button></div>{selectedNgoLoading ? <p>जानकारी लोड हो रही है…</p> : selectedNgoDetails && <div className="ngo-detail-list">{(() => { const form = selectedNgoDetails.registrationFormData && typeof selectedNgoDetails.registrationFormData === 'object' ? selectedNgoDetails.registrationFormData as Record<string, unknown> : {}; const pick = (...keys: string[]) => keys.map(key => form[key]).find(value => value !== undefined && value !== null && String(value).trim() !== ''); const price = selectedNgoDetails.subscriptionPrice ?? selectedNgoDetails.planPrice ?? pick('planPrice'); const labels = language === 'hi' ? ['स्थिति', 'जिला', 'राज्य', 'संपर्क व्यक्ति', 'ईमेल', 'फोन', 'उद्देश्य', 'सब्सक्रिप्शन प्लान', 'फीस', 'वैधता (दिन)', 'सदस्य ID'] : ['Status', 'District', 'State', 'Contact person', 'Email', 'Phone', 'Mission', 'Subscription plan', 'Fee', 'Validity (days)', 'Member ID']; const statusValue = String(selectedNgoDetails.status || '').toUpperCase(); const displayStatus = language === 'hi' ? (['LIVE', 'ACTIVE', 'APPROVED'].includes(statusValue) ? 'सक्रिय' : statusValue === 'PENDING' ? 'लंबित' : statusValue === 'INACTIVE' ? 'निष्क्रिय' : selectedNgoDetails.status) : selectedNgoDetails.status; return ([[displayStatus, selectedNgoDetails.status], [selectedNgoDetails.district || selectedNgoDetails.city || pick('district', 'city'), selectedNgoDetails.district || selectedNgoDetails.city || pick('district', 'city')], [selectedNgoDetails.state || pick('state'), selectedNgoDetails.state || pick('state')], [selectedNgoDetails.contactName || pick('contactName', 'contact'), selectedNgoDetails.contactName || pick('contactName', 'contact')], [selectedNgoDetails.contactEmail || selectedNgoDetails.email || pick('email', 'contactEmail'), selectedNgoDetails.contactEmail || selectedNgoDetails.email || pick('email', 'contactEmail')], [selectedNgoDetails.contactPhone || selectedNgoDetails.phone || pick('phone', 'contactPhone'), selectedNgoDetails.contactPhone || selectedNgoDetails.phone || pick('phone', 'contactPhone')], [selectedNgoDetails.mission || selectedNgoDetails.description || pick('mission', 'description'), selectedNgoDetails.mission || selectedNgoDetails.description || pick('mission', 'description')], [selectedNgoDetails.subscriptionPlanName || selectedNgoDetails.subscriptionPlan || pick('subscriptionPlanName', 'subscriptionPlan'), selectedNgoDetails.subscriptionPlanName || selectedNgoDetails.subscriptionPlan || pick('subscriptionPlanName', 'subscriptionPlan')], [price != null ? `₹${Number(price).toLocaleString('en-IN')}` : undefined, price != null ? `₹${Number(price).toLocaleString('en-IN')}` : undefined], [selectedNgoDetails.subscriptionDurationDays ?? selectedNgoDetails.planDurationDays ?? pick('planDurationDays'), selectedNgoDetails.subscriptionDurationDays ?? selectedNgoDetails.planDurationDays ?? pick('planDurationDays')], [selectedNgoDetails.id, selectedNgoDetails.id]] as Array<[unknown, unknown]>).map(([value], index) => ({label: labels[index], value: index === 0 ? displayStatus : value})).filter(({value}) => value !== undefined && value !== null && String(value).trim() !== '').map(({label, value}) => <div className="ngo-detail-row" key={label}><strong>{label}</strong><span>{String(value)}</span></div>); })()}<p className="ngo-detail-note">{language === 'hi' ? 'यहाँ NGO की ज़रूरी जानकारी दिखाई जाती है। भुगतान संदर्भ की जाँच सब्सक्रिप्शन अनुभाग में करें।' : 'Only essential NGO details are shown here. Check the payment reference in the Subscription section.'}</p></div>}<div className="modal-actions">{authUser && isSuperAdmin(authUser) && selectedNgoDetails && <><button className="outline-button" disabled={ngoActionBusy} onClick={() => void changeNgoStatus()}>{ngoActionBusy ? 'कृपया प्रतीक्षा करें…' : ['LIVE', 'ACTIVE', 'APPROVED'].includes(String(selectedNgoDetails.status || '').toUpperCase()) ? 'NGO Deactivate करें' : 'NGO Activate करें'}</button><button className="outline-button" disabled={ngoActionBusy} style={{ color: '#b91c1c', borderColor: '#fecaca' }} onClick={() => void deleteNgoPermanently()}><Trash2 size={16}/>{ngoActionBusy ? 'कृपया प्रतीक्षा करें…' : 'NGO Delete करें'}</button></>}<button className="primary-button" disabled={ngoActionBusy} onClick={() => setSelectedNgoDetails(null)}>बंद करें</button></div></section></div>}
    {toast && <div className="toast"><CheckCircle2 size={18}/>{toast}<button onClick={() => setToast('')} aria-label="Dismiss"><X size={16}/></button></div>}
  </div>;
}
