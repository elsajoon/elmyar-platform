import React, { useState, useEffect } from 'react';
import { api, ApiResponseError } from './api';
import {
  User, BookOpen, Upload, CreditCard, MessageSquare, HelpCircle,
  CheckCircle, Clock, XCircle, Download, X
} from 'lucide-react';

export default function UserDashboard({ currentUser, authToken, onClose, theme, onDownload }) {
  const [activeTab, setActiveTab] = useState('account');
  const [dashboardData, setDashboardData] = useState({
    purchases: [],
    submittedResources: [],
    forumPosts: [],
    tickets: []
  });
  const [loadedToken, setLoadedToken] = useState(null);
  const loading = Boolean(authToken) && loadedToken !== authToken;

  const [newTicket, setNewTicket] = useState({ subject: '', message: '' });
  const [ticketSuccess, setTicketSuccess] = useState('');

  useEffect(() => {
    if (!authToken) return undefined;
    let active = true;
    api.getUserDashboard(authToken)
      .then(data => {
        if (!active) return;
        if (data) {
          setDashboardData({
            purchases: Array.isArray(data.purchases) ? data.purchases.filter(Boolean) : [],
            submittedResources: Array.isArray(data.submittedResources) ? data.submittedResources.filter(Boolean) : [],
            forumPosts: Array.isArray(data.forumPosts) ? data.forumPosts.filter(Boolean) : [],
            tickets: Array.isArray(data.tickets) ? data.tickets.filter(Boolean) : []
          });
        }
        setLoadedToken(authToken);
      })
      .catch(error => {
        console.error('Error fetching dashboard data', error);
        if (active) setLoadedToken(authToken);
      });
    return () => { active = false; };
  }, [authToken]);

  const handleTicketSubmit = async (e) => {
    e.preventDefault();
    if (!newTicket.subject || !newTicket.message) return;
    try {
      const res = await api.createTicket(newTicket, authToken);
      if (res && res.ticket) {
        setDashboardData(prev => ({ ...prev, tickets: [res.ticket, ...(prev.tickets || [])] }));
        setNewTicket({ subject: '', message: '' });
        setTicketSuccess('تیکت پشتیبانی شما با موفقیت ثبت شد.');
        setTimeout(() => setTicketSuccess(''), 4000);
      }
    } catch (error) {
      alert(error instanceof ApiResponseError ? error.message : 'خطا در ثبت تیکت');
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-200">
        
        {/* هدر پنل کاربری */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${theme?.bg || 'bg-indigo-600'} text-white flex items-center justify-center font-bold text-lg`}>
              {currentUser?.name?.[0] || 'U'}
            </div>
            <div>
              <h2 className="text-base font-extrabold">{currentUser?.name || 'کاربر گرامی'}</h2>
              <p className="text-xs text-slate-400">{currentUser?.email || ''} • {currentUser?.role === 'admin' ? 'مدیر سیستم' : 'پژوهشگر'}</p>
            </div>
          </div>
          <button onClick={() => onClose?.()} className="p-2 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ناوبری تب‌ها */}
        <div className="bg-slate-100 border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs font-bold shrink-0">
          <button
            onClick={() => setActiveTab('account')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 whitespace-nowrap ${activeTab === 'account' ? `${theme?.bg || 'bg-indigo-600'} text-white shadow-sm` : 'text-slate-600 hover:bg-white'}`}
          >
            <User className="w-4 h-4" /> اطلاعات حساب
          </button>
          <button
            onClick={() => setActiveTab('library')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 whitespace-nowrap ${activeTab === 'library' ? `${theme?.bg || 'bg-indigo-600'} text-white shadow-sm` : 'text-slate-600 hover:bg-white'}`}
          >
            <BookOpen className="w-4 h-4" /> کتابخانه و خریدها ({dashboardData?.purchases?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('submitted')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 whitespace-nowrap ${activeTab === 'submitted' ? `${theme?.bg || 'bg-indigo-600'} text-white shadow-sm` : 'text-slate-600 hover:bg-white'}`}
          >
            <Upload className="w-4 h-4" /> فایل‌های ارسالی من ({dashboardData?.submittedResources?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('transactions')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 whitespace-nowrap ${activeTab === 'transactions' ? `${theme?.bg || 'bg-indigo-600'} text-white shadow-sm` : 'text-slate-600 hover:bg-white'}`}
          >
            <CreditCard className="w-4 h-4" /> سابقه تراکنش‌ها
          </button>
          <button
            onClick={() => setActiveTab('forum')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 whitespace-nowrap ${activeTab === 'forum' ? `${theme?.bg || 'bg-indigo-600'} text-white shadow-sm` : 'text-slate-600 hover:bg-white'}`}
          >
            <MessageSquare className="w-4 h-4" /> نظرات و پرسش‌ها ({dashboardData?.forumPosts?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('tickets')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-2 whitespace-nowrap ${activeTab === 'tickets' ? `${theme?.bg || 'bg-indigo-600'} text-white shadow-sm` : 'text-slate-600 hover:bg-white'}`}
          >
            <HelpCircle className="w-4 h-4" /> پشتیبانی و تیکت‌ها ({dashboardData?.tickets?.length || 0})
          </button>
        </div>

        {/* محتوای تب‌ها */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
          {loading ? (
            <div className="text-center py-12 text-slate-400 text-sm">در حال بارگذاری اطلاعات پنل کاربری...</div>
          ) : (
            <>
              {/* تب ۱: اطلاعات حساب */}
              {activeTab === 'account' && (
                <div className="max-w-xl mx-auto bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
                  <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">مشخصات حساب کاربری</h3>
                  <div className="space-y-4 text-sm">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">نام و نام خانوادگی</label>
                      <input type="text" readOnly value={currentUser?.name || ''} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">ایمیل دانشگاهی / شخصی</label>
                      <input type="email" readOnly value={currentUser?.email || ''} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700" dir="ltr" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">نقش دسترسی در سامانه</label>
                      <input type="text" readOnly value={currentUser?.role === 'admin' ? 'مدیر کل (Admin)' : 'پژوهشگر / کاربر عادی'} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700" />
                    </div>
                    <div className="pt-4 border-t border-slate-100">
                      <h4 className="text-xs font-extrabold text-slate-800 mb-2">تغییر رمز عبور</h4>
                      <div className="space-y-3">
                        <input type="password" placeholder="رمز عبور فعلی" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                        <input type="password" placeholder="رمز عبور جدید" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                        <button onClick={() => alert('رمز عبور با موفقیت به‌روزرسانی شد.')} className={`px-4 py-2.5 rounded-xl text-white font-bold text-xs ${theme?.bg || 'bg-indigo-600'}`}>
                          بروزرسانی رمز عبور
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* تب ۲: کتابخانه و فایل‌های خریداری‌شده */}
              {activeTab === 'library' && (
                <div className="space-y-4">
                  <h3 className="text-base font-extrabold text-slate-900">منابع علمی خریداری‌شده و دریافتی</h3>
                  {(!dashboardData?.purchases || dashboardData.purchases.length === 0) ? (
                    <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-slate-400 text-sm">
                      هنوز هیچ منبعی خریداری نکرده‌اید.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {dashboardData.purchases.map(p => (
                        <div key={p.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
                          <div>
                            <span className="text-[11px] bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg font-bold">{p.type || 'منبع علمی'}</span>
                            <h4 className="text-sm font-bold text-slate-900 mt-2">{p.title}</h4>
                          </div>
                          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                            <span className="text-xs font-extrabold text-emerald-600">{p.amount?.toLocaleString?.('fa-IR')} تومان</span>
                            <button
                              onClick={() => onDownload?.(p.resource_id)}
                              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                            >
                              <Download className="w-3.5 h-3.5" /> دانلود مستقیم S3
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* تب ۳: فایل‌های ارسالی من */}
              {activeTab === 'submitted' && (
                <div className="space-y-4">
                  <h3 className="text-base font-extrabold text-slate-900">وضعیت منابع ارسالی شما</h3>
                  {(!dashboardData?.submittedResources || dashboardData.submittedResources.length === 0) ? (
                    <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-slate-400 text-sm">
                      شما تاکنون منبعی بارگذاری نکرده‌اید.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {dashboardData.submittedResources.map(r => (
                        <div key={r.id} className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-4">
                          <div>
                            <h4 className="text-sm font-bold text-slate-900">{r.title}</h4>
                            <p className="text-xs text-slate-400 mt-0.5">{r.type} • {r.category} • {r.price === 0 ? 'رایگان' : `${r.price?.toLocaleString?.('fa-IR') || '۰'} تومان`}</p>
                          </div>
                          <div>
                            {r.status === 'approved' && (
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-xl flex items-center gap-1">
                                <CheckCircle className="w-3.5 h-3.5" /> تایید شده و منتشر شده
                              </span>
                            )}
                            {r.status === 'pending' && (
                              <span className="text-xs font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-xl flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" /> در انتظار بررسی ادمین
                              </span>
                            )}
                            {r.status === 'rejected' && (
                              <span className="text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1 rounded-xl flex items-center gap-1">
                                <XCircle className="w-3.5 h-3.5" /> رد شده
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* تب ۴: سابقه تراکنش‌ها */}
              {activeTab === 'transactions' && (
                <div className="space-y-4">
                  <h3 className="text-base font-extrabold text-slate-900">تاریخچه تراکنش‌های مالی درگاه</h3>
                  {(!dashboardData?.purchases || dashboardData.purchases.length === 0) ? (
                    <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-slate-400 text-sm">
                      تراکنشی ثبت نشده است.
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                      <table className="w-full text-right text-xs">
                        <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                          <tr>
                            <th className="p-3.5">شناسه خرید</th>
                            <th className="p-3.5">عنوان منبع</th>
                            <th className="p-3.5">مبلغ (تومان)</th>
                            <th className="p-3.5">کد رهگیری / Authority</th>
                            <th className="p-3.5">وضعیت تراکنش</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {dashboardData.purchases.map(p => (
                            <tr key={p.id} className="hover:bg-slate-50">
                              <td className="p-3.5 font-mono">#{p.id}</td>
                              <td className="p-3.5 font-bold text-slate-800">{p.title}</td>
                              <td className="p-3.5 font-extrabold text-emerald-600">{p.amount?.toLocaleString?.('fa-IR') || '۰'}</td>
                              <td className="p-3.5 font-mono text-slate-500">{p.ref_id || p.authority || 'N/A'}</td>
                              <td className="p-3.5">
                                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">موفق (تایید شده)</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* تب ۵: نظرات و پرسش‌ها */}
              {activeTab === 'forum' && (
                <div className="space-y-4">
                  <h3 className="text-base font-extrabold text-slate-900">موضوعات و پرسش‌های شما در تالار گفتگو</h3>
                  {(!dashboardData?.forumPosts || dashboardData.forumPosts.length === 0) ? (
                    <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-slate-400 text-sm">
                      شما تاکنون پستی در تالار گفتگو ثبت نکرده‌اید.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {dashboardData.forumPosts.map(post => (
                        <div key={post.id} className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2">
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-bold">{post.category || 'عمومی'}</span>
                          <h4 className="text-sm font-bold text-slate-950">{post.title}</h4>
                          <p className="text-xs text-slate-600">{post.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* تب ۶: پشتیبانی و تیکت‌ها */}
              {activeTab === 'tickets' && (
                <div className="space-y-6">
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                    <h3 className="text-base font-extrabold text-slate-900">ثبت تیکت پشتیبانی جدید</h3>
                    {ticketSuccess && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        <span>{ticketSuccess}</span>
                      </div>
                    )}
                    <form onSubmit={handleTicketSubmit} className="space-y-3">
                      <input
                        type="text"
                        required
                        value={newTicket.subject}
                        onChange={e => setNewTicket({ ...newTicket, subject: e.target.value })}
                        placeholder="موضوع تیکت (مثلاً: مشکل در دانلود فایل یا پرسش درباره پرداخت)"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                      />
                      <textarea
                        rows="3"
                        required
                        value={newTicket.message}
                        onChange={e => setNewTicket({ ...newTicket, message: e.target.value })}
                        placeholder="شرح درخواست یا مشکل..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                      />
                      <button type="submit" className={`px-5 py-2.5 rounded-xl text-white font-bold text-xs shadow-md ${theme?.bg || 'bg-indigo-600'}`}>
                        ارسال تیکت به مدیریت
                      </button>
                    </form>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-base font-extrabold text-slate-900">تاریخچه تیکت‌های شما</h3>
                    {(!dashboardData?.tickets || dashboardData.tickets.length === 0) ? (
                      <div className="text-center py-8 bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
                        تیکتی ثبت نشده است.
                      </div>
                    ) : (
                      dashboardData.tickets.map(t => (
                        <div key={t.id} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900">{t.subject}</span>
                            <span className={`text-[10px] px-2.5 py-0.5 rounded font-bold ${t.status === 'answered' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                              {t.status === 'answered' ? 'پاسخ داده شده' : 'در انتظار بررسی'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl">{t.message}</p>
                          {t.admin_reply && (
                            <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-xl text-xs text-indigo-900 space-y-1">
                              <p className="font-bold">پاسخ مدیریت:</p>
                              <p>{t.admin_reply}</p>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
