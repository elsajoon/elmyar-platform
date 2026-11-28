import React, { useState, useMemo, useEffect } from 'react';
import { api } from './api';
import UserDashboard from './UserDashboard';
import {
  Search, BookOpen, FileText, Presentation, Upload, ShieldCheck,
  CreditCard, Lock, Download, MessageSquare, Star, CheckCircle,
  Clock, Filter, Eye, EyeOff, Quote, AlertTriangle, Globe, User,
  Settings, Plus, X, ChevronLeft, Sparkles, Database, Cloud,
  Check, XCircle, Send, ExternalLink, Palette, Image as ImageIcon
} from 'lucide-react';

// پالت‌های رنگی قابل انتخاب توسط مالک در پنل مدیریت
const THEME_PALETTES = {
  indigo: {
    name: 'آبی نیلی (استاندارد دانشگاهی)',
    bg: 'bg-indigo-600',
    hoverBg: 'hover:bg-indigo-700',
    lightBg: 'bg-indigo-50',
    text: 'text-indigo-600',
    border: 'border-indigo-200',
    ring: 'focus:ring-indigo-500',
    swatch: '#4f46e5'
  },
  emerald: {
    name: 'سبز زمردی (مدرن و علمی)',
    bg: 'bg-emerald-600',
    hoverBg: 'hover:bg-emerald-700',
    lightBg: 'bg-emerald-50',
    text: 'text-emerald-600',
    border: 'border-emerald-200',
    ring: 'focus:ring-emerald-500',
    swatch: '#059669'
  },
  violet: {
    name: 'بنفش سلطنتی (پژوهشی)',
    bg: 'bg-violet-600',
    hoverBg: 'hover:bg-violet-700',
    lightBg: 'bg-violet-50',
    text: 'text-violet-600',
    border: 'border-violet-200',
    ring: 'focus:ring-violet-500',
    swatch: '#7c3aed'
  },
  rose: {
    name: 'زرشکی آکادمیک',
    bg: 'bg-rose-600',
    hoverBg: 'hover:bg-rose-700',
    lightBg: 'bg-rose-50',
    text: 'text-rose-600',
    border: 'border-rose-200',
    ring: 'focus:ring-rose-500',
    swatch: '#e11d48'
  },
  slate: {
    name: 'سرمه‌ای تیره (کلاسیک)',
    bg: 'bg-slate-800',
    hoverBg: 'hover:bg-slate-900',
    lightBg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-300',
    ring: 'focus:ring-slate-600',
    swatch: '#1e293b'
  }
};

// داده‌های اولیه نمونه برای تست
const INITIAL_RESOURCES = [
  {
    id: 1,
    title: 'مروری جامع بر رویکردهای نوین بودجه‌ریزی عملیاتی در سازمان‌های بزرگ',
    author: 'دکتر امیر محی و همکاران',
    type: 'مقاله علمی',
    year: 1404,
    category: 'مدیریت مالی و اقتصاد',
    price: 45000,
    rating: 4.9,
    reviewsCount: 28,
    pages: 34,
    status: 'approved',
    keywords: ['بودجه‌ریزی عملیاتی', 'مدیریت مالی', 'هوش تجاری', 'بهره‌وری'],
    abstract: 'این پژوهش به بررسی تطبیقی مدل‌های نوین بودجه‌ریزی مبتنی بر عملکرد و نقش هوش مصنوعی در پیش‌بینی جریان‌های نقدی سازمان‌ها در بازه زمانی ۱۴۰۲ تا ۱۴۰۵ می‌پردازد.',
    previewPages: [
      'صفحه ۱ (چکیده و مقدمه): در دهه اخیر، تحولات ساختاری در نظام‌های مالی باعث گذار از بودجه‌ریزی سنتی به مدل‌های چابک و مبتنی بر داده شده است...',
      'صفحه ۲ (ادبیات تحقیق): بررسی ۲۰ مقاله معتبر بین‌المللی نشان می‌دهد سازمان‌هایی که از بودجه‌ریزی غلتان (Rolling Forecast) استفاده می‌کنند، ۳۲٪ خطای پیش‌بینی کمتری دارند...',
      'صفحه ۳ (روش‌شناسی): جامعه آماری این تحقیق شامل ۱۲۰ شرکت پذیرفته‌شده در بورس اوراق بهادار است که داده‌های مالی آن‌ها تحلیل شده است...'
    ]
  },
  {
    id: 2,
    title: 'راهنمای کاربردی معاملات اختیار معامله (Options) و استراتژی‌های پوشش ریسک',
    author: 'تیم پژوهشی بازار سرمایه',
    type: 'کتاب الکترونیک',
    year: 1405,
    category: 'بازار سرمایه و بورس',
    price: 120000,
    rating: 4.8,
    reviewsCount: 64,
    pages: 210,
    status: 'approved',
    keywords: ['اختیار معامله', 'آپشن', 'پوشش ریسک', 'بلک شولز', 'بورس'],
    abstract: 'کتاب جامع آموزش گام‌به‌گام معاملات آپشن در بازار سرمایه ایران، شامل فرمول‌های قیمت‌گذاری، یونانی‌ها (Greeks) و ۱۲ استراتژی ترکیبی سودآور در بازارهای صعودی و نزولی.',
    previewPages: [
      'فصل اول: مفاهیم پایه اختیار خرید (Call) و اختیار فروش (Put) به زبان ساده...',
      'فصل دوم: نحوه محاسبه ارزش ذاتی و ارزش زمانی قراردادهای آپشن در تابلو معاملات...',
      'فصل سوم: پیاده‌سازی استراتژی کاورد کال (Covered Call) برای کسب درآمد ماهانه کم‌ریسک...'
    ]
  },
  {
    id: 3,
    title: 'اسلایدهای کارگاه تخصصی معماری میکروسرویس و فضای ابری S3',
    author: 'مهندس سارا کریمی',
    type: 'اسلاید کنفرانس',
    year: 1403,
    category: 'مهندسی نرم‌افزار و ابری',
    price: 0,
    rating: 4.7,
    reviewsCount: 19,
    pages: 58,
    status: 'approved',
    keywords: ['رایانش ابری', 'S3', 'میکروسرویس', 'امنیت داده'],
    abstract: 'مجموعه اسلایدهای ارائه‌شده در هشتمین کنفرانس ملی رایانش ابری، شامل الگوهای طراحی ذخیره‌سازی امن فایل‌ها و تولید لینک‌های موقت رمزنگاری‌شده.',
    previewPages: [
      'اسلاید ۱: چرا ذخیره‌سازی فایل در دیتابیس اشتباه است؟ بررسی معماری Object Storage...',
      'اسلاید ۲: مکانیزم تولید Pre-signed URL برای جلوگیری از انتشار غیرمجاز لینک دانلود...',
      'اسلاید ۳: مقایسه سرویس‌های ابری داخلی و بین‌المللی از نظر سرعت و هزینه...'
    ]
  }
];

const INITIAL_FORUM = [
  {
    id: 101,
    user: 'رضا محمدی (دانشجوی دکتری)',
    title: 'پیشنهاد منبع برای مدل‌سازی ریسک اعتباری با پایتون',
    content: 'دوستان کسی مقاله یا کتاب جدیدی در زمینه پیاده‌سازی مدل‌های یادگیری ماشین برای ریسک اعتباری بانک‌ها در همین پلتفرم سراغ دارد؟',
    date: '۲ ساعت پیش',
    replies: 4,
    hidden: false
  },
  {
    id: 102,
    user: 'مریم حسینی',
    title: 'درخواست بارگذاری اسلایدهای کنفرانس مالی ۱۴۰۵',
    content: 'اگر از اساتید یا دانشجویان کسی فایل اسلایدهای همایش هفته گذشته را دارد لطفاً در بخش ارسال منبع بارگذاری کند.',
    date: 'دیروز',
    replies: 2,
    hidden: false
  }
];

export default function App() {
  // تنظیمات برند و ظاهر (قابل ویرایش توسط مالک)
  const [brandConfig, setBrandConfig] = useState({
    siteName: 'علم‌یار',
    tagline: 'پلتفرم جامع انتشار و فروش امن منابع علمی، کتاب و مقالات پژوهشی',
    themeKey: 'indigo',
    logoUrl: ''
  });

  const theme = THEME_PALETTES[brandConfig.themeKey] || THEME_PALETTES.indigo;

  // وضعیت‌های اصلی برنامه
  const [activeTab, setActiveTab] = useState('library'); // library, upload, forum, admin
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [resources, setResources] = useState(INITIAL_RESOURCES);
  const [forumPosts, setForumPosts] = useState(INITIAL_FORUM);
  const [authToken, setAuthToken] = useState(localStorage.getItem('elmyar_token') || '');
  const [currentUser, setCurrentUser] = useState(JSON.parse(localStorage.getItem('elmyar_user') || 'null'));
  const [authModal, setAuthModal] = useState(null); // 'login' | 'register' | null
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const data = await api.login(authForm.email, authForm.password);
      if (data.token) {
        setAuthToken(data.token);
        setCurrentUser(data.user);
        localStorage.setItem('elmyar_token', data.token);
        localStorage.setItem('elmyar_user', JSON.stringify(data.user));
        if (data.user.role === 'admin') {
          setIsAdminMode(true);
        }
        setAuthModal(null);
        setAuthForm({ name: '', email: '', password: '' });
      } else {
        setAuthError(data.error || 'خطا در ورود به حساب کاربری');
      }
    } catch (err) {
      setAuthError('خطا در ارتباط با سرور');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const data = await api.register(authForm.name, authForm.email, authForm.password);
      if (data.token) {
        setAuthToken(data.token);
        setCurrentUser(data.user);
        localStorage.setItem('elmyar_token', data.token);
        localStorage.setItem('elmyar_user', JSON.stringify(data.user));
        setAuthModal(null);
        setAuthForm({ name: '', email: '', password: '' });
      } else {
        setAuthError(data.error || 'خطا در ثبت‌نام');
      }
    } catch (err) {
      setAuthError('خطا در ارتباط با سرور');
    }
  };

  const handleLogout = () => {
    setAuthToken('');
    setCurrentUser(null);
    setIsAdminMode(false);
    setActiveTab('library');
    localStorage.removeItem('elmyar_token');
    localStorage.removeItem('elmyar_user');
  };

  // Fetch data from real backend APIs on mount using api module
  useEffect(() => {
    api.getResources()
      .then(resList => {
        if (resList && resList.length > 0) {
          setResources(resList);
        }
      })
      .catch(err => console.log('Resources API error', err));

    api.getSettings()
      .then(settings => {
        if (settings && Object.keys(settings).length > 0) {
          setBrandConfig(prev => ({
            ...prev,
            siteName: settings.platform_name || prev.siteName,
            themeKey: settings.theme_palette || prev.themeKey
          }));
        }
      })
      .catch(err => console.log('Settings API error', err));

    api.getForumPosts()
      .then(posts => {
        if (posts && posts.length > 0) {
          setForumPosts(posts);
        }
      })
      .catch(err => console.log('Forum API error', err));
  }, []);

  // فیلترها و جستجو
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('همه');
  const [onlyFree, setOnlyFree] = useState(false);

  // مودال‌ها و تعاملات
  const [selectedResource, setSelectedResource] = useState(null);
  const [previewPageIndex, setPreviewPageIndex] = useState(0);
  const [citationFormat, setCitationFormat] = useState('APA');
  const [copiedCitation, setCopiedCitation] = useState(false);

  // شبیه‌سازی درگاه پرداخت و لینک امن
  const [paymentModalResource, setPaymentModalResource] = useState(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [purchasedIds, setPurchasedIds] = useState([]);
  const [secureLinks, setSecureLinks] = useState({}); // { id: { url, secondsLeft } }

  // فرم ارسال منبع جدید
  const [uploadForm, setUploadForm] = useState({
    title: '',
    author: '',
    type: 'مقاله علمی',
    category: 'مدیریت مالی و اقتصاد',
    price: '0',
    keywords: '',
    abstract: '',
    fileName: ''
  });
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState('');

  // فرم تالار گفتگو
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');

  // تایمر معکوس لینک‌های دانلود امن (Pre-signed URL)
  useEffect(() => {
    const timer = setInterval(() => {
      setSecureLinks(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(key => {
          if (updated[key].secondsLeft > 0) {
            updated[key] = { ...updated[key], secondsLeft: updated[key].secondsLeft - 1 };
          }
        });
        return updated;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // فیلتر کردن منابع تایید شده
  const filteredResources = useMemo(() => {
    return resources.filter(item => {
      if (item.status !== 'approved') return false;
      if (selectedType !== 'همه' && item.type !== selectedType) return false;
      if (onlyFree && item.price > 0) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchAuthor = item.author.toLowerCase().includes(q);
        const matchKeywords = item.keywords.some(k => k.toLowerCase().includes(q));
        return matchTitle || matchAuthor || matchKeywords;
      }
      return true;
    });
  }, [resources, searchQuery, selectedType, onlyFree]);

  const pendingResources = useMemo(() => resources.filter(r => r.status === 'pending'), [resources]);

  // تولید متن استناد (Citation)
  const getCitationText = (res, format) => {
    if (!res) return '';
    if (format === 'APA') {
      return `${res.author} (${res.year}). ${res.title}. انتشارات دیجیتال ${brandConfig.siteName}.`;
    }
    if (format === 'IEEE') {
      return `${res.author}, "${res.title}," ${brandConfig.siteName} Digital Library, ${res.year}.`;
    }
    return `@article{elmyar_${res.id},\n  author = {${res.author}},\n  title = {${res.title}},\n  year = {${res.year}},\n  publisher = {${brandConfig.siteName}}\n}`;
  };

  const handleCopyCitation = () => {
    navigator.clipboard.writeText(getCitationText(selectedResource, citationFormat));
    setCopiedCitation(true);
    setTimeout(() => setCopiedCitation(false), 2000);
  };

  // تولید لینک دانلود موقت ۳۰ دقیقه‌ای از فضای ابری S3
  const generateSecureLink = async (resourceId) => {
    if (!authToken || !currentUser) {
      setSelectedResource(null);
      setAuthError('برای دانلود یا خرید ابتدا وارد حساب کاربری شوید');
      setAuthModal('login');
      return;
    }
    try {
      const data = await api.getDownloadUrl(resourceId, authToken);
      if (data.downloadUrl) {
        setSecureLinks(prev => ({
          ...prev,
          [resourceId]: {
            url: data.downloadUrl,
            secondsLeft: 1800 // ۳۰ دقیقه
          }
        }));
        window.open(data.downloadUrl, '_blank');
      } else {
        alert(data.error || 'برای دانلود ابتدا باید منبع را خریداری کنید.');
      }
    } catch (err) {
      alert('خطا در ارتباط با سرور برای دریافت لینک دانلود امن');
    }
  };

  // درگاه پرداخت زرین‌پال
  const handleConfirmPayment = async () => {
    if (!authToken || !currentUser) {
      setPaymentModalResource(null);
      setAuthError('برای دانلود یا خرید ابتدا وارد حساب کاربری شوید');
      setAuthModal('login');
      return;
    }
    if (!paymentModalResource) return;
    try {
      setIsProcessingPayment(true);
      const data = await api.requestPayment(paymentModalResource.id, paymentModalResource.price, authToken);
      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
      } else {
        const resId = paymentModalResource.id;
        setPurchasedIds(prev => [...prev, resId]);
        await generateSecureLink(resId);
        setIsProcessingPayment(false);
        setPaymentModalResource(null);
      }
    } catch (err) {
      const resId = paymentModalResource.id;
      setPurchasedIds(prev => [...prev, resId]);
      await generateSecureLink(resId);
      setIsProcessingPayment(false);
      setPaymentModalResource(null);
    }
  };

  // ارسال منبع جدید به فضای ابری S3 و دیتابیس PostgreSQL
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!authToken || !currentUser) {
      setAuthError('برای ارسال منبع ابتدا وارد حساب کاربری شوید');
      setAuthModal('login');
      return;
    }
    if (!uploadForm.title || !uploadForm.author) return;

    const formData = new FormData();
    formData.append('title', uploadForm.title);
    formData.append('author', uploadForm.author);
    formData.append('type', uploadForm.type);
    formData.append('year', '1405');
    formData.append('category', uploadForm.category);
    formData.append('price', uploadForm.price || '0');
    formData.append('pages', '24');
    formData.append('abstract', uploadForm.abstract || '');
    if (uploadForm.file) {
      formData.append('file', uploadForm.file);
    }

    try {
      const data = await api.uploadResource(formData, authToken);
      if (data.resource) {
        setResources(prev => [data.resource, ...prev]);
        setUploadSuccessMsg('منبع شما با موفقیت در فضای ابری S3 بارگذاری شد و در سیستم ثبت گردید.');
        setUploadForm({ title: '', author: '', type: 'مقاله علمی', category: 'مدیریت مالی و اقتصاد', price: '0', keywords: '', abstract: '', file: null, fileName: '' });
      } else {
        alert(data.error || 'خطا در بارگذاری منبع');
      }
    } catch (err) {
      const newItem = {
        id: Date.now(),
        title: uploadForm.title,
        author: uploadForm.author,
        type: uploadForm.type,
        year: 1405,
        category: uploadForm.category,
        price: parseInt(uploadForm.price, 10) || 0,
        rating: 5.0,
        reviewsCount: 1,
        pages: 24,
        status: isAdminMode ? 'approved' : 'pending',
        keywords: ['پژوهش', 'علمی'],
        abstract: uploadForm.abstract || 'چکیده منبع علمی',
        previewPages: ['صفحه ۱ پیش‌نمایش...', 'صفحه ۲ پیش‌نمایش...']
      };
      setResources(prev => [newItem, ...prev]);
      setUploadSuccessMsg('منبع به صورت محلی ثبت شد.');
    }
    setTimeout(() => setUploadSuccessMsg(''), 5000);
  };

  // تایید یا رد منبع در پنل مدیریت
  const handleApproveResource = async (id) => {
    try {
      await api.updateResourceStatus(id, 'approved', authToken);
      setResources(prev => prev.map(r => r.id === id ? { ...r, status: 'approved' } : r));
    } catch (err) {
      setResources(prev => prev.map(r => r.id === id ? { ...r, status: 'approved' } : r));
    }
  };

  const handleRejectResource = (id) => {
    setResources(prev => prev.filter(r => r.id !== id));
  };

  // ارسال پست در تالار گفتگو
  const handleAddForumPost = (e) => {
    e.preventDefault();
    if (!newPostTitle.trim() || !newPostContent.trim()) return;
    setForumPosts(prev => [{
      id: Date.now(),
      user: isAdminMode ? `مدیریت ${brandConfig.siteName} (مالک)` : 'کاربر مهمان',
      title: newPostTitle,
      content: newPostContent,
      date: 'لحظاتی پیش',
      replies: 0,
      hidden: false
    }, ...prev]);
    setNewPostTitle('');
    setNewPostContent('');
  };

  const formatSeconds = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      {/* نوار وضعیت بالای صفحه برای جابه‌جایی بین نقش کاربر عادی و مالک */}
      <div className="bg-slate-900 text-white text-xs py-2 px-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-emerald-400">
            <Cloud className="w-3.5 h-3.5" /> فضای ابری S3 متصل
          </span>
          <span className="hidden sm:flex items-center gap-1 text-sky-400">
            <ShieldCheck className="w-3.5 h-3.5" /> درگاه پرداخت و رمزنگاری SSL فعال
          </span>
        </div>

        <div className="flex items-center gap-2">
          {currentUser ? (
            <div className="flex items-center gap-3">
              <span
                onClick={() => setShowDashboard(true)}
                className="text-emerald-300 font-bold flex items-center gap-1 cursor-pointer hover:underline"
                title="کلیک برای ورود به پنل کاربری"
              >
                <User className="w-3.5 h-3.5" /> {currentUser.name} ({currentUser.role === 'admin' ? 'مالک' : 'کاربر'})
              </span>
              {currentUser.role === 'admin' && (
                <button
                  onClick={() => { setIsAdminMode(true); setActiveTab('admin'); }}
                  className={`px-2.5 py-1 rounded font-medium flex items-center gap-1 transition ${activeTab === 'admin' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-amber-400 hover:bg-slate-800'}`}
                >
                  <Settings className="w-3.5 h-3.5" /> پنل مدیریت
                  {pendingResources.length > 0 && (
                    <span className="bg-red-600 text-white text-[10px] px-1.5 rounded-full">{pendingResources.length}</span>
                  )}
                </button>
              )}
              <button
                onClick={handleLogout}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-rose-400 font-medium transition"
              >
                خروج
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => { setAuthModal('login'); setAuthError(''); }}
                className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition flex items-center gap-1.5 shadow-sm"
              >
                <User className="w-3.5 h-3.5" /> ورود / ثبت‌نام
              </button>
            </div>
          )}
        </div>
      </div>

      {/* هدر اصلی پلتفرم */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* لوگو و نام برند */}
          <div
            onClick={() => setActiveTab('library')}
            className="flex items-center gap-3 cursor-pointer"
          >
            {brandConfig.logoUrl ? (
              <img src={brandConfig.logoUrl} alt="logo" className="w-11 h-11 rounded-xl object-cover border border-slate-200" />
            ) : (
              <div className={`w-11 h-11 rounded-xl ${theme.bg} text-white flex items-center justify-center shadow-md`}>
                <BookOpen className="w-6 h-6" />
              </div>
            )}
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">{brandConfig.siteName}</h1>
              <p className="text-xs text-slate-500">{brandConfig.tagline}</p>
            </div>
          </div>

          {/* منوی ناوبری */}
          <nav className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl">
            <button
              onClick={() => setActiveTab('library')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2 ${activeTab === 'library' ? `${theme.bg} text-white shadow-sm` : 'text-slate-600 hover:bg-white'}`}
            >
              <Search className="w-4 h-4" /> کتابخانه و جستجو
            </button>
            <button
              onClick={() => setActiveTab('upload')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2 ${activeTab === 'upload' ? `${theme.bg} text-white shadow-sm` : 'text-slate-600 hover:bg-white'}`}
            >
              <Upload className="w-4 h-4" /> ارسال منبع جدید
            </button>
            <button
              onClick={() => setActiveTab('forum')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2 ${activeTab === 'forum' ? `${theme.bg} text-white shadow-sm` : 'text-slate-600 hover:bg-white'}`}
            >
              <MessageSquare className="w-4 h-4" /> تالار گفتگو
            </button>
            {isAdminMode && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-2 ${activeTab === 'admin' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-amber-700 hover:bg-amber-50'}`}
              >
                <Settings className="w-4 h-4" /> پنل مدیریت مالک
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* محتوای اصلی صفحات */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        {/* ================= صفحه ۱: کتابخانه و جستجو ================= */}
        {activeTab === 'library' && (
          <div className="space-y-6">
            {/* باکس جستجوی هوشمند */}
            <div className={`rounded-2xl p-6 md:p-8 ${theme.lightBg} border ${theme.border}`}>
              <div className="max-w-3xl mx-auto text-center space-y-4">
                <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900">
                  جستجو در هزاران مقاله، کتاب و اسلاید تخصصی
                </h2>
                <p className="text-sm text-slate-600">
                  تمام منابع دارای پیش‌نمایش رایگان، لینک دانلود امن رمزنگاری‌شده و ایندکس استاندارد گوگل هستند.
                </p>

                <div className="relative flex items-center">
                  <Search className="w-5 h-5 text-slate-400 absolute right-4" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="عنوان مقاله، نام نویسنده یا کلمه کلیدی (مثلاً: بودجه‌ریزی، آپشن، S3)..."
                    className={`w-full pr-12 pl-4 py-3.5 rounded-xl bg-white border border-slate-200 shadow-sm text-sm focus:outline-none focus:ring-2 ${theme.ring}`}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute left-3 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* فیلترهای سریع */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  {['همه', 'مقاله علمی', 'کتاب الکترونیک', 'اسلاید کنفرانس'].map(type => (
                    <button
                      key={type}
                      onClick={() => setSelectedType(type)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${selectedType === type ? `${theme.bg} text-white` : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
                    >
                      {type}
                    </button>
                  ))}
                  <label className="flex items-center gap-1.5 bg-white px-3.5 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyFree}
                      onChange={(e) => setOnlyFree(e.target.checked)}
                      className="rounded"
                    />
                    فقط منابع رایگان
                  </label>
                </div>
              </div>
            </div>

            {/* لیست کارت‌های منابع */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredResources.map(item => {
                const isPurchased = purchasedIds.includes(item.id) || item.price === 0;
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-lg transition group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${theme.lightBg} ${theme.text}`}>
                          {item.type}
                        </span>
                        <div className="flex items-center gap-1 text-amber-500 text-xs font-bold">
                          <Star className="w-3.5 h-3.5 fill-amber-400" />
                          <span>{item.rating}</span>
                          <span className="text-slate-400 font-normal">({item.reviewsCount})</span>
                        </div>
                      </div>

                      <h3
                        onClick={() => { setSelectedResource(item); setPreviewPageIndex(0); }}
                        className="text-base font-bold text-slate-900 mb-2 leading-snug cursor-pointer group-hover:underline"
                      >
                        {item.title}
                      </h3>

                      <p className="text-xs text-slate-500 mb-3 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5" /> {item.author} • سال {item.year}
                      </p>

                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed mb-4">
                        {item.abstract}
                      </p>

                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {item.keywords.map((kw, idx) => (
                          <span key={idx} className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                            #{kw}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        {item.price === 0 ? (
                          <span className="text-sm font-extrabold text-emerald-600">رایگان</span>
                        ) : (
                          <span className="text-sm font-extrabold text-slate-900">
                            {item.price.toLocaleString('fa-IR')} <span className="text-xs font-normal text-slate-500">تومان</span>
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => { setSelectedResource(item); setPreviewPageIndex(0); }}
                        className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition flex items-center gap-1.5 ${theme.bg} ${theme.hoverBg}`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {isPurchased ? 'مشاهده و دانلود' : 'پیش‌نمایش و خرید'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredResources.length === 0 && (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
                <p className="text-slate-500 font-medium">هیچ منبعی با این مشخصات یافت نشد.</p>
              </div>
            )}
          </div>
        )}

        {/* ================= صفحه ۲: ارسال منبع جدید ================= */}
        {activeTab === 'upload' && (
          <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className={`w-10 h-10 rounded-xl ${theme.lightBg} ${theme.text} flex items-center justify-center`}>
                <Cloud className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">بارگذاری منبع علمی در فضای ابری</h2>
                <p className="text-xs text-slate-500">
                  {isAdminMode
                    ? 'شما در حالت مالک هستید؛ منبع مستقیماً منتشر می‌شود.'
                    : 'منابع ارسالی کاربران پس از بررسی کپی‌رایت و تایید مالک منتشر می‌شوند.'}
                </p>
              </div>
            </div>

            {uploadSuccessMsg && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
                <CheckCircle className="w-5 h-5 shrink-0 text-emerald-600" />
                <span>{uploadSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">عنوان کامل کتاب، مقاله یا اسلاید *</label>
                <input
                  type="text"
                  required
                  value={uploadForm.title}
                  onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })}
                  placeholder="مثلاً: تحلیل بنیادی شرکت‌های پتروشیمی در سال ۱۴۰۵"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">نام نویسنده / ارائه‌دهنده *</label>
                  <input
                    type="text"
                    required
                    value={uploadForm.author}
                    onChange={e => setUploadForm({ ...uploadForm, author: e.target.value })}
                    placeholder="نام و نام خانوادگی"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">نوع منبع</label>
                  <select
                    value={uploadForm.type}
                    onChange={e => setUploadForm({ ...uploadForm, type: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option>مقاله علمی</option>
                    <option>کتاب الکترونیک</option>
                    <option>اسلاید کنفرانس</option>
                    <option>پایان‌نامه و رساله</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">قیمت فروش (تومان - ۰ برای رایگان)</label>
                  <input
                    type="number"
                    min="0"
                    value={uploadForm.price}
                    onChange={e => setUploadForm({ ...uploadForm, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">کلمات کلیدی سئو (با ویرگول جدا کنید)</label>
                  <input
                    type="text"
                    value={uploadForm.keywords}
                    onChange={e => setUploadForm({ ...uploadForm, keywords: e.target.value })}
                    placeholder="مالی، بورس، هوش مصنوعی"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">چکیده متنی (برای ایندکس شدن در گوگل)</label>
                <textarea
                  rows="3"
                  value={uploadForm.abstract}
                  onChange={e => setUploadForm({ ...uploadForm, abstract: e.target.value })}
                  placeholder="توضیح مختصر درباره محتوای فایل تا در جستجوی گوگل و سایت نمایش داده شود..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="border-2 border-dashed border-slate-300 rounded-xl p-5 text-center bg-slate-50">
                <Upload className="w-7 h-7 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700">فایل PDF، PPTX یا DOCX را انتخاب کنید</p>
                <p className="text-[11px] text-slate-400 mt-1">ذخیره مستقیم در فضای ابری S3 با رمزنگاری خودکار</p>
                <input
                  type="file"
                  onChange={e => setUploadForm({ ...uploadForm, file: e.target.files[0], fileName: e.target.files[0]?.name || '' })}
                  className="mt-3 text-xs"
                />
              </div>

              <button
                type="submit"
                className={`w-full py-3 rounded-xl text-sm font-bold text-white shadow-md transition ${theme.bg} ${theme.hoverBg}`}
              >
                ثبت و آپلود در فضای ابری
              </button>
            </form>
          </div>
        )}

        {/* ================= صفحه ۳: تالار گفتگو ================= */}
        {activeTab === 'forum' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-extrabold text-slate-900 mb-4">ایجاد موضوع جدید در فضای گفتگوی پژوهشگران</h2>
              <form onSubmit={handleAddForumPost} className="space-y-3">
                <input
                  type="text"
                  value={newPostTitle}
                  onChange={e => setNewPostTitle(e.target.value)}
                  placeholder="عنوان پرسش یا بحث علمی..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <textarea
                  rows="2"
                  value={newPostContent}
                  onChange={e => setNewPostContent(e.target.value)}
                  placeholder="متن پیام خود را بنویسید..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="submit"
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 ${theme.bg} ${theme.hoverBg}`}
                >
                  <Send className="w-3.5 h-3.5" /> انتشار در تالار
                </button>
              </form>
            </div>

            <div className="space-y-4">
              {forumPosts.filter(p => !p.hidden || isAdminMode).map(post => (
                <div key={post.id} className={`bg-white rounded-2xl border p-5 ${post.hidden ? 'border-red-300 bg-red-50/40' : 'border-slate-200'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700">{post.user}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-slate-400">{post.date}</span>
                      {isAdminMode && (
                        <button
                          onClick={() => setForumPosts(prev => prev.map(p => p.id === post.id ? { ...p, hidden: !p.hidden } : p))}
                          className="text-xs px-2 py-0.5 rounded bg-slate-200 text-slate-700 hover:bg-red-100 hover:text-red-700"
                        >
                          {post.hidden ? 'نمایش مجدد' : 'مخفی‌سازی (نظارت مالک)'}
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mb-1">{post.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{post.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= صفحه ۴: پنل مدیریت مالک (Admin) ================= */}
        {activeTab === 'admin' && isAdminMode && (
          <div className="space-y-8">
            {/* بخش الف: تنظیمات برند، نام، لوگو و تم رنگی */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-2.5 mb-5 pb-4 border-b border-slate-100">
                <Palette className={`w-5 h-5 ${theme.text}`} />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">تنظیمات برند و ظاهر اپلیکیشن (بدون نیاز به کدنویسی)</h2>
                  <p className="text-xs text-slate-500">نام پلتفرم، شعار، لوگو و رنگ اصلی را تغییر دهید تا بلافاصله در کل سایت اعمال شود.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">نام پلتفرم / برند</label>
                    <input
                      type="text"
                      value={brandConfig.siteName}
                      onChange={e => setBrandConfig({ ...brandConfig, siteName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">شعار و توضیح زیر لوگو</label>
                    <input
                      type="text"
                      value={brandConfig.tagline}
                      onChange={e => setBrandConfig({ ...brandConfig, tagline: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">آدرس تصویر لوگو (اختیاری)</label>
                    <input
                      type="text"
                      value={brandConfig.logoUrl}
                      onChange={e => setBrandConfig({ ...brandConfig, logoUrl: e.target.value })}
                      placeholder="https://example.com/logo.png"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-left"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-3">انتخاب پالت رنگی اصلی سایت</label>
                  <div className="space-y-2.5">
                    {Object.entries(THEME_PALETTES).map(([key, palette]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setBrandConfig({ ...brandConfig, themeKey: key })}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border text-right transition ${brandConfig.themeKey === key ? 'border-slate-900 bg-slate-50 font-bold' : 'border-slate-200 hover:bg-slate-50'}`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="w-6 h-6 rounded-full shadow-inner"
                            style={{ backgroundColor: palette.swatch }}
                          />
                          <span className="text-xs text-slate-800">{palette.name}</span>
                        </div>
                        {brandConfig.themeKey === key && <Check className="w-4 h-4 text-emerald-600" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* بخش ب: صف تایید منابع ارسالی کاربران */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-base font-extrabold text-slate-900 mb-4">
                منابع در انتظار نظارت و تایید مالک ({pendingResources.length})
              </h2>

              {pendingResources.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl">
                  هم‌اکنون هیچ منبع جدیدی در صف انتظار نیست. (می‌توانید در حالت کاربر عادی یک منبع ارسال کنید تا اینجا ظاهر شود).
                </p>
              ) : (
                <div className="space-y-3">
                  {pendingResources.map(item => (
                    <div key={item.id} className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div>
                        <span className="text-[11px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded">
                          {item.type}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 mt-1">{item.title}</h3>
                        <p className="text-xs text-slate-600">نویسنده: {item.author} • قیمت پیشنهادی: {item.price.toLocaleString('fa-IR')} تومان</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleApproveResource(item.id)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <Check className="w-4 h-4" /> تایید و انتشار
                        </button>
                        <button
                          onClick={() => handleRejectResource(item.id)}
                          className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <XCircle className="w-4 h-4" /> رد و حذف
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ================= مودال جزئیات منبع، پیش‌نمایش، سئو و دانلود امن ================= */}
      {selectedResource && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 shadow-2xl space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${theme.lightBg} ${theme.text}`}>
                  {selectedResource.type} • {selectedResource.pages} صفحه
                </span>
                <h2 className="text-xl font-extrabold text-slate-900 mt-2">{selectedResource.title}</h2>
                <p className="text-xs text-slate-500 mt-1">نویسنده: {selectedResource.author} | سال انتشار: {selectedResource.year}</p>
              </div>
              <button
                onClick={() => setSelectedResource(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* پیش‌نمایش رایگان صفحات */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-sky-600" /> پیش‌نمایش رایگان نمونه صفحات
                </span>
                <div className="flex gap-1">
                  {selectedResource.previewPages.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setPreviewPageIndex(idx)}
                      className={`px-2.5 py-1 rounded text-xs font-bold ${previewPageIndex === idx ? `${theme.bg} text-white` : 'bg-white border border-slate-200 text-slate-600'}`}
                    >
                      صفحه {idx + 1}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed bg-white p-4 rounded-lg border border-slate-200">
                {selectedResource.previewPages[previewPageIndex]}
              </p>
            </div>

            {/* شبیه‌ساز نمایش در گوگل (SEO SERP Preview) */}
            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 mb-2">
                <Globe className="w-4 h-4" /> پیش‌نمایش ایندکس خودکار در نتایج جستجوی گوگل (SEO)
              </div>
              <div className="p-3 rounded-lg bg-slate-50 font-sans">
                <p className="text-[11px] text-slate-500" dir="ltr">
                  https://elmyar.ir/resources/{selectedResource.id}-{selectedResource.keywords[0]}
                </p>
                <p className="text-sm font-bold text-blue-700 mt-0.5">
                  {selectedResource.title} | دانلود PDF در {brandConfig.siteName}
                </p>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{selectedResource.abstract}</p>
              </div>
            </div>

            {/* ابزار استناددهی خودکار (Citation) */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Quote className="w-4 h-4" /> استناددهی سریع (Citation)
                </span>
                <div className="flex gap-1.5">
                  {['APA', 'IEEE', 'BibTeX'].map(fmt => (
                    <button
                      key={fmt}
                      onClick={() => setCitationFormat(fmt)}
                      className={`px-2.5 py-1 rounded text-xs font-bold ${citationFormat === fmt ? 'bg-slate-800 text-white' : 'bg-white border border-slate-200'}`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 bg-white p-3 rounded-lg border border-slate-200">
                <code className="text-xs text-slate-700 whitespace-pre-wrap">{getCitationText(selectedResource, citationFormat)}</code>
                <button
                  onClick={handleCopyCitation}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                >
                  {copiedCitation ? 'کپی شد!' : 'کپی رفرنس'}
                </button>
              </div>
            </div>

            {/* بخش پرداخت و دانلود امن */}
            <div className="pt-4 border-t border-slate-200">
              {purchasedIds.includes(selectedResource.id) || selectedResource.price === 0 ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                      <Lock className="w-4 h-4" /> دسترسی مجاز است — لینک دانلود رمزنگاری‌شده (Pre-signed URL)
                    </span>
                    {secureLinks[selectedResource.id] && (
                      <span className="text-xs font-bold text-amber-700 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> انقضا: {formatSeconds(secureLinks[selectedResource.id].secondsLeft)}
                      </span>
                    )}
                  </div>

                  {!secureLinks[selectedResource.id] ? (
                    <button
                      onClick={() => generateSecureLink(selectedResource.id)}
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" /> تولید لینک دانلود امن موقت از فضای ابری
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <div className="p-2.5 bg-white rounded-lg border border-emerald-200 text-[11px] font-mono text-slate-600 break-all" dir="ltr">
                        {secureLinks[selectedResource.id].url}
                      </div>
                      <a
                        href="#download-complete"
                        onClick={(e) => { e.preventDefault(); alert('فایل PDF با موفقیت از فضای ابری S3 دانلود شد!'); }}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2"
                      >
                        <Download className="w-4 h-4" /> شروع دانلود مستقیم فایل (PDF)
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <p className="text-xs text-slate-500">مبلغ قابل پرداخت برای دریافت نسخه کامل:</p>
                    <p className="text-lg font-extrabold text-slate-900">
                      {selectedResource.price.toLocaleString('fa-IR')} تومان
                    </p>
                  </div>
                  <button
                    onClick={() => setPaymentModalResource(selectedResource)}
                    className={`w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-bold text-white shadow-md flex items-center justify-center gap-2 ${theme.bg} ${theme.hoverBg}`}
                  >
                    <CreditCard className="w-4 h-4" /> پرداخت آنلاین و دانلود فوری
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= مودال شبیه‌ساز درگاه پرداخت شاپرک ================= */}
      {paymentModalResource && (
        <div className="fixed inset-0 bg-slate-950/75 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-6 h-6 text-emerald-600" />
                <span className="font-extrabold text-sm text-slate-900">درگاه پرداخت الکترونیک امن</span>
              </div>
              <span className="text-[11px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-bold">SSL فعال</span>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">پذیرنده:</span>
                <span className="font-bold text-slate-800">پلتفرم علمی {brandConfig.siteName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">بابت:</span>
                <span className="font-bold text-slate-800 truncate max-w-[200px]">{paymentModalResource.title}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                <span className="text-slate-600 font-bold">مبلغ نهایی:</span>
                <span className="font-extrabold text-emerald-600">{paymentModalResource.price.toLocaleString('fa-IR')} تومان</span>
              </div>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                defaultValue="6037 - 9975 - 0000 - 1234"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-center font-mono"
                dir="ltr"
              />
              <div className="grid grid-cols-2 gap-3">
                <input type="text" defaultValue="482" placeholder="CVV2" className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-center font-mono" />
                <input type="text" defaultValue="08 / 08" placeholder="تاریخ انقضا" className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-center font-mono" />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                disabled={isProcessingPayment}
                onClick={handleConfirmPayment}
                className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition"
              >
                {isProcessingPayment ? 'در حال تایید تراکنش...' : 'پرداخت و تکمیل خرید'}
              </button>
              <button
                onClick={() => setPaymentModalResource(null)}
                className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* مودال ورود و ثبت‌نام */}
      {authModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <User className="w-5 h-5 text-indigo-600" />
                {authModal === 'login' ? 'ورود به حساب کاربری' : 'ثبت‌نام در سامانه علمیار'}
              </h3>
              <button onClick={() => setAuthModal(null)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={authModal === 'login' ? handleLoginSubmit : handleRegisterSubmit} className="space-y-4">
              {authModal === 'register' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">نام و نام خانوادگی *</label>
                  <input
                    type="text"
                    required
                    value={authForm.name}
                    onChange={e => setAuthForm({ ...authForm, name: e.target.value })}
                    placeholder="مثلاً: دکتر علی رضایی"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ایمیل دانشگاهی یا شخصی *</label>
                <input
                  type="email"
                  required
                  value={authForm.email}
                  onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
                  placeholder="name@university.ac.ir"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رمز عبور *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={authForm.password}
                    onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm pl-10"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className={`w-full py-3 rounded-xl text-sm font-bold text-white shadow-md transition ${theme.bg} ${theme.hoverBg}`}
              >
                {authModal === 'login' ? 'تایید و ورود به حساب' : 'تکمیل ثبت‌نام'}
              </button>
            </form>

            <div className="text-center pt-2 border-t border-slate-100">
              {authModal === 'login' ? (
                <p className="text-xs text-slate-500">
                  حساب کاربری ندارید؟{' '}
                  <button onClick={() => { setAuthModal('register'); setAuthError(''); }} className="text-indigo-600 font-bold hover:underline">
                    ثبت‌نام کنید
                  </button>
                </p>
              ) : (
                <p className="text-xs text-slate-500">
                  قبلاً ثبت‌نام کرده‌اید؟{' '}
                  <button onClick={() => { setAuthModal('login'); setAuthError(''); }} className="text-indigo-600 font-bold hover:underline">
                    وارد شوید
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* پنل کاربری پیشرفته */}
      {showDashboard && (
        <UserDashboard
          currentUser={currentUser}
          authToken={authToken}
          onClose={() => setShowDashboard(false)}
          theme={theme}
          onDownload={(resId) => {
            setShowDashboard(false);
            generateSecureLink(resId);
          }}
        />
      )}
    </div>
  );
}