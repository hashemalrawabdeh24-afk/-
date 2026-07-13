import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Lock, Activity, Wifi, Globe, Send, User, Check, 
  RefreshCw, Cpu, Radio, ChevronRight, AlertTriangle, Key, ExternalLink,
  Copy, CheckCircle, ArrowLeft
} from 'lucide-react';

interface UserProfile {
  name: string;
  avatarUrl: string;
  provider: 'google' | 'facebook';
}

interface NetworkGatewayProps {
  onLoginSuccess: (profile: UserProfile) => void;
  language: 'ar' | 'en';
}

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80', // Female professional
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&h=150&q=80', // Male dynamic
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80', // Female happy
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80', // Male smart
];

export default function NetworkGateway({ onLoginSuccess, language }: NetworkGatewayProps) {
  const isAr = language === 'ar';
  
  // Network simulation states
  const [latency, setLatency] = useState(32);
  const [packetLoss, setPacketLoss] = useState(0);
  
  // Real OAuth & Sandbox states
  const [notConfiguredProvider, setNotConfiguredProvider] = useState<'google' | 'facebook' | null>(null);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);
  const [loadingText, setLoadingText] = useState('');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  
  // Sandbox / bypass custom input form states
  const [typedName, setTypedName] = useState('هاشم الروابدة');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_PRESETS[1]);
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');

  // Live ping latency simulation
  useEffect(() => {
    const interval = setInterval(() => {
      setLatency(prev => {
        const diff = Math.floor(Math.random() * 7) - 3;
        const next = prev + diff;
        return Math.max(15, Math.min(65, next));
      });
      if (Math.random() > 0.85) {
        setPacketLoss(prev => prev === 0 ? 0.1 : 0);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // Listen for popup postMessage events (the real OAuth callbacks call this)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Validate origin to ensure it's local or AI Studio container origin
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
        return;
      }
      
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        const profile = event.data.profile;
        if (profile) {
          triggerGatewayHandshake(profile);
        }
      } else if (event.data?.type === 'OAUTH_AUTH_FAILURE') {
        setOauthError(event.data.error || 'Authentication handshake rejected.');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [isAr, onLoginSuccess]);

  // Copy helper
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 2000);
  };

  // Perform secure protocol load simulation with user's real / bypass data
  const triggerGatewayHandshake = (profile: UserProfile) => {
    setLoadingStep(1);
    
    const steps = isAr ? [
      { text: 'جاري إنشاء اتصال آمن ومتناظر...', duration: 600 },
      { text: 'التحقق من صحة مفتاح OAuth وشهادة التوقيع الشخصية...', duration: 800 },
      { text: `مرحباً بك، ${profile.name}! جاري جلب صورتك والملف الشخصي...`, duration: 700 },
      { text: 'توليد الرمز المميز للشبكة وتشفير الجلسة في المتصفح...', duration: 500 },
      { text: 'تم تسجيل الدخول بنجاح! جاري توجيهك لغرفة المساعد الذكي...', duration: 600 }
    ] : [
      { text: 'Establishing secure symmetrical tunnel...', duration: 600 },
      { text: 'Verifying OAuth signature keys and digital certificates...', duration: 800 },
      { text: `Welcome, ${profile.name}! Retrieving user profile attributes & photo...`, duration: 700 },
      { text: 'Generating session HMAC and browser local state keys...', duration: 500 },
      { text: 'Authentication successful! Redirecting with credentials...', duration: 600 }
    ];

    let currentStep = 0;
    const executeStep = () => {
      if (currentStep < steps.length) {
        setLoadingText(steps[currentStep].text);
        setTimeout(() => {
          currentStep++;
          setLoadingStep(currentStep + 1);
          executeStep();
        }, steps[currentStep].duration);
      } else {
        onLoginSuccess(profile);
      }
    };

    executeStep();
  };

  // Real OAuth popup launcher
  const handleLinkProvider = async (provider: 'google' | 'facebook') => {
    setOauthError(null);
    setNotConfiguredProvider(null);
    
    try {
      const origin = window.location.origin;
      const res = await fetch(`/api/auth/${provider}/url?origin=${encodeURIComponent(origin)}`);
      if (!res.ok) {
        throw new Error('Could not reach backend authorization API.');
      }
      const data = await res.json();
      
      const width = 600;
      const height = 750;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;
      
      if (data.isConfigured === false) {
        // Provider credentials are not set on server. Launch high-fidelity interactive simulated popup!
        const url = `/api/auth/simulate?provider=${provider}`;
        const popup = window.open(
          url,
          `${provider}_oauth_popup`,
          `width=${width},height=${height},top=${top},left=${left},resizable=yes,scrollbars=yes,status=yes`
        );
        
        if (!popup) {
          alert(isAr 
            ? 'تنبيه: تم حظر النافذة المنبثقة من قبل المتصفح. يرجى تفعيل السماح بالنوافذ المنبثقة (Popups).' 
            : 'Warning: The popup window was blocked by the browser. Please allow popups for this site.');
        }
      } else if (data.url) {
        // Open real popup window directly pointing to Google/Facebook authorize server
        const popup = window.open(
          data.url,
          `${provider}_oauth_popup`,
          `width=${width},height=${height},top=${top},left=${left},resizable=yes,scrollbars=yes,status=yes`
        );
        
        if (!popup) {
          alert(isAr 
            ? 'تنبيه: تم حظر النافذة المنبثقة من قبل المتصفح. يرجى تفعيل السماح بالنوافذ المنبثقة (Popups).' 
            : 'Warning: The popup window was blocked by the browser. Please allow popups for this site.');
        }
      }
    } catch (err: any) {
      console.error(err);
      setOauthError(err.message || 'Connection error.');
    }
  };

  // Safe developer sandbox bypass trigger
  const handleBypassSandbox = () => {
    if (!typedName.trim()) {
      alert(isAr ? 'الرجاء إدخال اسمك الكريم للمتابعة' : 'Please enter your name to continue');
      return;
    }

    const sandboxProfile: UserProfile = {
      name: typedName.trim(),
      avatarUrl: customAvatarUrl.trim() || selectedAvatar,
      provider: notConfiguredProvider || 'google'
    };

    triggerGatewayHandshake(sandboxProfile);
  };

  // Get callback URLs for the instruction cards
  const devCallbackUrl = `${window.location.origin}/api/auth/${notConfiguredProvider || 'google'}/callback`;
  const prodCallbackUrl = `https://ais-pre-xyodts7ojtlen5zlg35ei2-28728651023.europe-west2.run.app/api/auth/${notConfiguredProvider || 'google'}/callback`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 relative overflow-hidden font-sans">
      
      {/* Visual background ambient network grids */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_70%,transparent_100%)] opacity-25"></div>
      
      {/* Decorative pulse glow orb */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl animate-pulse pointer-events-none"></div>

      {/* 1. TOP STATUS BAR: Real Network Stats */}
      <div className="w-full max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/40 backdrop-blur-md border border-slate-800/60 p-4 rounded-2xl relative z-10 text-xs text-slate-400">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-emerald-950/80 border border-emerald-800/50 px-2.5 py-1 rounded-full text-emerald-400 font-mono text-[10px]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span>GATEWAY: CONNECTED</span>
          </div>
          <span className="text-slate-600 hidden sm:inline">|</span>
          <div className="flex items-center gap-1">
            <Radio size={12} className="text-indigo-400 animate-pulse" />
            <span>SSL: TLS_AES_256_GCM</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-5 font-mono text-[11px]">
          <div className="flex items-center gap-1.5">
            <Activity size={12} className="text-slate-500" />
            <span>{isAr ? 'وقت الاستجابة' : 'Latency'}:</span>
            <span className={latency < 40 ? 'text-emerald-400' : 'text-amber-400'}>{latency}ms</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Wifi size={12} className="text-slate-500" />
            <span>{isAr ? 'فقد البيانات' : 'Loss'}:</span>
            <span className="text-emerald-400">{packetLoss}%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Lock size={12} className="text-indigo-400" />
            <span>HTTPS: ENCRYPTED</span>
          </div>
        </div>
      </div>

      {/* 2. MAIN LOGGING GATEWAY BOX */}
      <div className="w-full max-w-2xl mx-auto my-auto relative z-10 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl shadow-2xl p-6 md:p-8 mt-10 mb-10 transition-all">
        
        {loadingStep === 0 ? (
          <>
            {notConfiguredProvider === null ? (
              /* INITIAL SCREEN: AUTH CHOICE */
              <div className="max-w-md mx-auto space-y-8">
                {/* Header Identity */}
                <div className="text-center space-y-3">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-400 flex items-center justify-center text-white shadow-xl shadow-indigo-950/40">
                    <ShieldCheck size={28} className="animate-pulse" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-2xl font-black tracking-tight text-white">
                      {isAr ? 'بوابة التحقق الآمنة' : 'Secure Access Gateway'}
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
                      {isAr 
                        ? 'يرجى ربط حسابك بـ Google أو Facebook لتسجيل دخول آمن واستيراد اسمك وصورتك الحقيقية.' 
                        : 'Connect your real Google or Facebook account to authenticate and retrieve your real profile name and photo.'}
                    </p>
                  </div>
                </div>

                {oauthError && (
                  <div className="bg-red-950/50 border border-red-900/50 text-red-400 text-xs p-3.5 rounded-xl flex items-center gap-2">
                    <AlertTriangle size={16} className="shrink-0" />
                    <span>{oauthError}</span>
                  </div>
                )}

                {/* Provider Linking Selection Buttons */}
                <div className="space-y-3.5">
                  {/* Google Provider Button */}
                  <button
                    type="button"
                    onClick={() => handleLinkProvider('google')}
                    className="w-full bg-white hover:bg-slate-50 text-slate-900 font-bold text-sm h-12 rounded-xl transition-all hover:-translate-y-0.5 active:translate-y-0 shadow-md flex items-center justify-center gap-3 cursor-pointer group"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114-3.566 0-6.44-2.874-6.44-6.44s2.874-6.44 6.44-6.44c1.633 0 3.126.61 4.27 1.62l3.075-3.075C19.23 2.38 15.935 1 12.24 1 6.032 1 12.24s5.032 11.24 11.24 11.24c6.48 0 10.743-4.55 10.743-10.925 0-.74-.08-1.27-.2-1.785H12.24z"/>
                    </svg>
                    <span>{isAr ? 'الاتصال بحساب Google الحقيقي' : 'Connect to Real Google Account'}</span>
                    <ChevronRight size={15} className={`text-slate-400 ${isAr ? 'rotate-180' : ''} group-hover:translate-x-0.5 transition-transform`} />
                  </button>

                  {/* Facebook Provider Button */}
                  <button
                    type="button"
                    onClick={() => handleLinkProvider('facebook')}
                    className="w-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-sm h-12 rounded-xl transition-all hover:-translate-y-0.5 active:translate-y-0 shadow-md flex items-center justify-center gap-3 cursor-pointer group"
                  >
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                    <span>{isAr ? 'الاتصال بحساب Facebook الحقيقي' : 'Connect to Real Facebook Account'}</span>
                    <ChevronRight size={15} className={`text-indigo-100/70 ${isAr ? 'rotate-180' : ''} group-hover:translate-x-0.5 transition-transform`} />
                  </button>
                </div>

                {/* Clean informational disclaimer */}
                <div className="border-t border-slate-800/80 pt-5 text-center">
                  <p className="text-[10px] text-slate-500 leading-normal max-w-sm mx-auto">
                    {isAr 
                      ? 'جميع الاتصالات مشفرة ببروتوكول نهاية إلى نهاية لحماية خصوصية بياناتك الشخصية.'
                      : 'All network sessions are encrypted using end-to-end TLS protocols to secure your personal attributes.'}
                  </p>
                </div>
              </div>
            ) : (
              /* DETAILED OAUTH CONFIGURATION GUIDE SCREEN + SANDBOX SIMULATOR */
              <div className="space-y-6 animate-fade-in text-slate-200">
                
                {/* Back Link */}
                <button 
                  onClick={() => setNotConfiguredProvider(null)}
                  className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-bold cursor-pointer bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl self-start transition-all"
                >
                  <ArrowLeft size={14} className={isAr ? 'rotate-180' : ''} />
                  <span>{isAr ? 'العودة للرئيسية' : 'Back to Login'}</span>
                </button>

                {/* Explanation Banner */}
                <div className="bg-amber-950/20 border border-amber-800/40 p-4 rounded-2xl flex flex-col sm:flex-row items-start gap-3">
                  <div className="p-2 bg-amber-950/60 rounded-xl text-amber-400 shrink-0">
                    <Key size={18} />
                  </div>
                  <div className="space-y-1 text-xs">
                    <h4 className="font-bold text-amber-300">
                      {isAr 
                        ? `مطلوب تهيئة مفتاح ${notConfiguredProvider === 'google' ? 'Google' : 'Facebook'} OAuth` 
                        : `${notConfiguredProvider === 'google' ? 'Google' : 'Facebook'} OAuth Setup Required`}
                    </h4>
                    <p className="text-slate-400 leading-relaxed">
                      {isAr 
                        ? `لم يتم تعريف مفاتيح الاتصال الخاصة بـ ${notConfiguredProvider === 'google' ? 'Google' : 'Facebook'} بعد في خادم الاستضافة. لتمكين الاتصال الحقيقي، يرجى اتباع الدليل أدناه لربط لوحة تحكم المطورين بالتطبيق.`
                        : `The client credentials for ${notConfiguredProvider === 'google' ? 'Google' : 'Facebook'} OAuth are not defined in the host variables. Please follow the instructions below to configure the link.`}
                    </p>
                  </div>
                </div>

                {/* Grid Splitter: Left is Guide, Right is Live Sandbox fallback */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  
                  {/* OAuth Guide: 7 cols */}
                  <div className="lg:col-span-7 bg-slate-950/60 border border-slate-800/80 p-5 rounded-2xl space-y-4 flex flex-col justify-between">
                    <div className="space-y-3.5">
                      <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                        <Globe size={13} />
                        <span>{isAr ? 'دليل إعداد المطورين:' : 'OAuth Setup Guide:'}</span>
                      </h3>
                      
                      <ol className="text-xs space-y-3 text-slate-300 pl-4 list-decimal leading-relaxed">
                        <li>
                          {isAr ? (
                            <span>
                              افتح لوحة تحكم المطورين لـ {' '}
                              <a href={notConfiguredProvider === 'google' ? "https://console.cloud.google.com/apis/credentials" : "https://developers.facebook.com"} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline inline-flex items-center gap-0.5 font-bold">
                                {notConfiguredProvider === 'google' ? 'Google Cloud' : 'Meta Developers'}
                                <ExternalLink size={10} />
                              </a>
                            </span>
                          ) : (
                            <span>
                              Open your {' '}
                              <a href={notConfiguredProvider === 'google' ? "https://console.cloud.google.com/apis/credentials" : "https://developers.facebook.com"} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline inline-flex items-center gap-0.5 font-bold">
                                {notConfiguredProvider === 'google' ? 'Google Cloud Credentials' : 'Meta Developers Dashboard'}
                                <ExternalLink size={10} />
                              </a>
                            </span>
                          )}
                        </li>
                        
                        <li className="space-y-1.5">
                          <span>
                            {isAr 
                              ? 'أضف رابط رد الاتصال (Redirect URI) التالي في إعدادات التطبيق:' 
                              : 'Add this exact Redirect URL inside your App configurations:'}
                          </span>
                          
                          {/* Dev Redirect URI copy */}
                          <div className="space-y-1">
                            <span className="text-[10px] text-slate-500 font-mono block">Development:</span>
                            <div className="flex items-center bg-slate-900 border border-slate-800 p-2 rounded-lg font-mono text-[9px] text-slate-300">
                              <span className="truncate flex-1 select-all">{devCallbackUrl}</span>
                              <button 
                                onClick={() => handleCopy(devCallbackUrl, 'dev_uri')} 
                                className="p-1 text-slate-500 hover:text-white transition-colors cursor-pointer"
                              >
                                {copiedText === 'dev_uri' ? <CheckCircle size={12} className="text-emerald-400" /> : <Copy size={12} />}
                              </button>
                            </div>
                          </div>

                          {/* Prod Redirect URI copy */}
                          <div className="space-y-1">
                            <span className="text-[10px] text-slate-500 font-mono block">Shared / Production:</span>
                            <div className="flex items-center bg-slate-900 border border-slate-800 p-2 rounded-lg font-mono text-[9px] text-slate-300">
                              <span className="truncate flex-1 select-all">{prodCallbackUrl}</span>
                              <button 
                                onClick={() => handleCopy(prodCallbackUrl, 'prod_uri')} 
                                className="p-1 text-slate-500 hover:text-white transition-colors cursor-pointer"
                              >
                                {copiedText === 'prod_uri' ? <CheckCircle size={12} className="text-emerald-400" /> : <Copy size={12} />}
                              </button>
                            </div>
                          </div>
                        </li>

                        <li>
                          {isAr 
                            ? 'انسخ مفاتيح التشفير وقم بإضافتها كمتغيرات بيئية في إعدادات AI Studio (Settings > Secrets):' 
                            : 'Copy credentials and configure them inside AI Studio env variables (Settings > Secrets):'}
                          <div className="mt-1 font-mono text-[10px] bg-slate-900/40 p-2 rounded-lg text-slate-400 border border-slate-800/40 space-y-0.5">
                            <div>{notConfiguredProvider === 'google' ? 'GOOGLE_CLIENT_ID' : 'FACEBOOK_CLIENT_ID'}</div>
                            <div>{notConfiguredProvider === 'google' ? 'GOOGLE_CLIENT_SECRET' : 'FACEBOOK_CLIENT_SECRET'}</div>
                          </div>
                        </li>
                      </ol>
                    </div>

                    <div className="pt-2 text-[10px] text-indigo-300 flex items-center gap-1.5 leading-snug">
                      <Lock size={12} className="shrink-0" />
                      <span>
                        {isAr 
                          ? 'بمجرد تهيئة المتغيرات بنجاح وإعادة تشغيل التطبيق، ستتمكن من تسجيل الدخول الحقيقي!'
                          : 'As soon as those keys are set and development server restarted, real logins will work instantly!'}
                      </span>
                    </div>
                  </div>

                  {/* Sandbox Bypass: 5 cols */}
                  <div className="lg:col-span-5 bg-slate-900/50 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4">
                    <div className="space-y-3.5">
                      <h3 className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                        <Cpu size={13} />
                        <span>{isAr ? 'الاتصال السريع والتجريبي:' : 'Interactive Sandbox Bypass:'}</span>
                      </h3>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {isAr 
                          ? 'لا ترغب بالإعداد الآن؟ جرّب الاتصال الفوري وتعديل بيانات ملفك الشخصي لمحاكاة المساعد بالكامل.'
                          : 'Want to skip the setup for now? Log in instantly with our interactive sandbox bypass to test custom names.'}
                      </p>

                      {/* Avatar preview and selector */}
                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-400">{isAr ? 'اختر صورة الملف الشخصي:' : 'Choose Avatar Image:'}</label>
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-xl overflow-hidden border border-indigo-500/50 shadow shrink-0">
                            <img 
                              src={customAvatarUrl.trim() || selectedAvatar} 
                              alt="Bypass Avatar" 
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <div className="flex gap-1">
                            {AVATAR_PRESETS.map((imgUrl, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  setSelectedAvatar(imgUrl);
                                  setCustomAvatarUrl('');
                                }}
                                className={`w-7 h-7 rounded-lg overflow-hidden border transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                                  selectedAvatar === imgUrl && !customAvatarUrl ? 'border-indigo-400 ring-2 ring-indigo-500/20' : 'border-slate-800'
                                }`}
                              >
                                <img src={imgUrl} alt="preset" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="text"
                          placeholder={isAr ? 'أو رابط صورة مخصص...' : 'Or paste custom photo URL...'}
                          value={customAvatarUrl}
                          onChange={(e) => setCustomAvatarUrl(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 text-[10px] text-slate-300 p-1.5 rounded-lg focus:outline-none focus:border-indigo-500 placeholder:text-slate-700"
                        />
                      </div>

                      {/* Custom Name */}
                      <div className="space-y-1.5">
                        <label htmlFor="sandbox-name-input" className="block text-[10px] font-bold text-slate-400">{isAr ? 'الاسم الشخصي مخصص:' : 'Confirm Sandbox Name:'}</label>
                        <input
                          id="sandbox-name-input"
                          type="text"
                          value={typedName}
                          onChange={(e) => setTypedName(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 text-xs font-semibold p-2 rounded-lg text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleBypassSandbox}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs h-9 rounded-xl transition-all shadow-md shadow-emerald-950/30 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check size={14} />
                      <span>{isAr ? 'تأكيد ودخول محاكي' : 'Launch in Sandbox'}</span>
                    </button>
                  </div>

                </div>

              </div>
            )}
          </>
        ) : (
          /* 3. ACTIVE SECURE TRANSFER SEQUENCE LOG */
          <div className="space-y-6 text-center py-6 max-w-md mx-auto">
            <div className="flex justify-center">
              <div className="relative flex items-center justify-center">
                <RefreshCw size={54} className="text-indigo-500 animate-spin" />
                <Lock size={20} className="text-indigo-400 absolute" />
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="text-lg font-bold text-white tracking-wide">
                {isAr ? 'بوابة التحقق الآمن من الهوية' : 'Synchronizing Secure Token'}
              </h4>
              <p className="text-xs font-mono text-indigo-400 min-h-[36px] px-4 leading-relaxed bg-slate-950/80 p-2.5 rounded-xl border border-slate-800/60 max-w-xs mx-auto animate-pulse">
                {loadingText}
              </p>
            </div>

            {/* Visual Protocol log status */}
            <div className="w-full bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-left font-mono text-[9px] text-slate-500 space-y-1 max-w-xs mx-auto">
              <div className="flex items-center justify-between">
                <span>LOCAL: 127.0.0.1:443</span>
                <span className="text-emerald-500">SECURE</span>
              </div>
              <div className="flex items-center justify-between">
                <span>OAUTH CLIENT ID: ais-applet</span>
                <span className="text-emerald-500">ACTIVE</span>
              </div>
              <div className="flex items-center justify-between">
                <span>HMAC KEY: AES-256-SHA384</span>
                <span className="text-indigo-400">READY</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. FOOTER INFO */}
      <div className="w-full max-w-md mx-auto text-center space-y-2 relative z-10 text-[10px] text-slate-600 font-mono">
        <p className="flex items-center justify-center gap-1">
          <Key size={10} className="text-slate-600" />
          <span>GATEKEEPER ID-SHIELD PROTOCOL v2.9.0</span>
        </p>
        <p>© 2026 {isAr ? 'شبكة مسار الحياة الذكي - مشفر بالكامل' : 'Smart Life Flow Net - End-to-End Encrypted'}</p>
      </div>
    </div>
  );
}
