import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import ForgotPassword from "./ForgotPassword";
import { API_URL } from "./config";

// Backend wala hi exact regex yahan rakhna (agar special chars alag hon toh update kar lena)
const PASSWORD_REGEX =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;

export default function LoginForm() {
    const [isLoginView, setIsLoginView] = useState(true);
    const [isForgotView, setIsForgotView] = useState(false);
    const [isOtpSent, setIsOtpSent] = useState(false);
    const [isSendingOtp, setIsSendingOtp] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [isSignUp, setIsSignUp] = useState(false);
    const [isLogin, setIsLogin] = useState(false);

    // --- FIX 1: formKey - yehi form ko pura destroy karke naya banayega ---
    const [formKey, setFormKey] = useState(0);

    // --- LOGIN KE ALAG STATE ---
    const [loginUsername, setLoginUsername] = useState("");
    const [loginPassword, setLoginPassword] = useState("");

    // --- SIGNUP KE ALAG STATE ---
    const [signupUsername, setSignupUsername] = useState("");
    const [signupPassword, setSignupPassword] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [passwordTouched, setPasswordTouched] = useState(false);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");

    const navigate = useNavigate();
    const { setAccessToken } = useAuth();

    const validatePassword = (val) => {
        if (!val) return "Password required hai";
        if (!PASSWORD_REGEX.test(val)) {
            return "Min 8 chars, 1 uppercase, 1 lowercase, 1 number & 1 special char (@$!%*?&#) chahiye";
        }
        return "";
    };

    const handleSignupPasswordChange = (e) => {
        const val = e.target.value;
        setSignupPassword(val);
        if (passwordTouched) {
            setPasswordError(validatePassword(val));
        }
    };

    const handleSignupPasswordBlur = () => {
        setPasswordTouched(true);
        setPasswordError(validatePassword(signupPassword));
    };

    const clearSignupForm = () => {
        setSignupUsername("");
        setSignupPassword("");
        setPasswordError("");
        setPasswordTouched(false);
        setName("");
        setEmail("");
        setOtp("");
        setIsOtpSent(false);
    };

    const clearLoginForm = () => {
        setLoginUsername("");
        setLoginPassword("");
    };

    const switchToLogin = () => {
        clearSignupForm();
        clearLoginForm();
        setShowPassword(false);
        setIsLoginView(true);
        setFormKey(prev => prev + 1); // <-- form ko naya banao
    };

    // --- FIX 2: YAHI MISS HO RAHA THA - signup bhi clear karo ---
    const switchToSignup = () => {
        clearLoginForm();
        clearSignupForm(); // <-- YE LINE MISSING THI
        setShowPassword(false);
        setIsLoginView(false);
        setFormKey(prev => prev + 1); // <-- form ko naya banao
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        if (isLogin) return;
        setIsLogin(true);
        try {
            const response = await fetch(`${API_URL}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: loginUsername, password: loginPassword }),
                credentials: 'include'
            });
            const data = await response.json();
            if (data.success) {
                setAccessToken(data.accessToken);
                alert("Login SuccessFull! Welcome Boss");
                clearLoginForm();
                navigate('/dashboard');
            } else {
                alert(data.message);
            }
        } catch (error) {
            console.error("Login Crashed", error);
        } finally {
            setIsLogin(false);
        }
    };

    const handleGetOtp = async () => {
        if (!email) {
            alert("Pehle email daalo bhai!");
            return;
        }
        setIsSendingOtp(true);
        try {
            const response = await fetch(`${API_URL}/api/auth/send-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
                credentials: 'include'
            });
            const data = await response.json();
            if (response.ok) {
                alert("OTP Bhej diya bhai teri email par!");
                setIsOtpSent(true);
            } else {
                alert(data.error || "OTP bhejne mein issue aaya");
            }
        } catch (error) {
            console.error("OTP Error:", error);
            alert("Server se connect nahi ho paya");
        } finally {
            setIsSendingOtp(false);
        }
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        if (isSignUp) return;

        // Submit pe bhi regex check (agar user bina blur kiye direct submit kare)
        const pwdErr = validatePassword(signupPassword);
        if (pwdErr) {
            setPasswordTouched(true);
            setPasswordError(pwdErr);
            return;
        }

        setIsSignUp(true);
        try {
            const response = await fetch(`${API_URL}/api/auth/signUp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: signupUsername, password: signupPassword, name, email, otp }),
                credentials: 'include'
            });
            const data = await response.json();
            console.log("SIGNUP RESPONSE:", data, "STATUS:", response.status);

            // --- FIX: success ki jagah response.ok check kar ---
            // Kyunki tera backend "Account Created successfully" bhej raha hai, success:true nahi
            if (response.ok || data.success || data.message?.includes("successfully") || data.message?.includes("Created")) {

                // 1. Pehle form ko DOM se hi saaf kar de
                e.target.reset();

                // 2. Phir saari state saaf kar de
                setSignupUsername("");
                setSignupPassword("");
                setPasswordError("");
                setPasswordTouched(false);
                setName("");
                setEmail("");
                setOtp("");
                setIsOtpSent(false);
                setLoginUsername("");
                setLoginPassword("");
                setShowPassword(false);

                // 3. Frictionless - alert hata diya, seedha login pe fek do
                // alert() mat laga, wo hi sab rok raha tha
                setIsLoginView(true);
                setFormKey(prev => prev + 1);

                // Optional - chhota sa toast jaisa alert, par baad me
                setTimeout(() => {
                    alert("Account Created Successfully! Please Login");
                }, 100);

            } else {
                alert(data.error || data.message || "Signup failed");
            }
        } catch (error) {
            console.error("Signup Crashed", error);
        } finally {
            setIsSignUp(false);
        }
    };

  return (
        <div className="min-h-screen lg:h-screen w-full bg-white text-slate-900 font-sans relative overflow-y-auto lg:overflow-hidden flex flex-col lg:flex-row items-center lg:items-stretch justify-center lg:justify-between px-5 sm:px-6 lg:p-0 pt-8 pb-6 gap-6 lg:gap-0 select-none">

            {/* Left Column: Mobile Header (untouched) + Desktop Brand & Preview Panel */}
            <div className="relative z-10 w-full lg:w-[54%] xl:w-[56%] lg:h-full lg:bg-slate-50 lg:border-r lg:border-slate-200/80 flex flex-col justify-center lg:justify-between py-1 lg:px-12 xl:px-16 lg:py-9 overflow-hidden">

                {/* Subtle Dot Grid (Desktop only) */}
                <div
                    className="hidden lg:block absolute inset-0 opacity-45 pointer-events-none"
                    style={{
                        backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
                        backgroundSize: "22px 22px"
                    }}
                ></div>

                {/* Mobile Header — 100% Untouched */}
                <div className="flex lg:hidden flex-col items-center text-center">
                    <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center shadow-md shrink-0">
                        <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                            <line x1="12" y1="22.08" x2="12" y2="12" />
                        </svg>
                    </div>
                    <div className="mt-3">
                        <div className="text-2xl font-extrabold tracking-tight leading-none text-slate-900">
                            Smart Inventory <span className="text-blue-600">Manager</span>
                        </div>
                    </div>
                </div>

                {/* Desktop Top Brand Bar */}
                <div className="hidden lg:flex relative z-10 items-center justify-between w-full">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center shadow-sm shrink-0">
                            <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                                <line x1="12" y1="22.08" x2="12" y2="12" />
                            </svg>
                        </div>
                        <div>
                            <div className="text-base font-extrabold tracking-tight leading-none text-slate-900">
                                Smart Inventory <span className="text-blue-600">Manager</span>
                            </div>
                            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Dukaan ka Stock + Udhar</p>
                        </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 shadow-2xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        Auto Alerts Active
                    </span>
                </div>

                {/* Desktop Center Content */}
                <div className="hidden lg:flex relative z-10 flex-col gap-6 my-auto max-w-xl">
                    <div>
                        <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-[1.15] text-slate-900">
                            Maal Kharab Hone Se<br />
                            <span className="text-blue-600">Pehle Pata Chalega.</span>
                        </h1>
                        <p className="text-sm text-slate-500 mt-2.5 leading-relaxed max-w-md">
                            Kaunsa maal expire hone wala hai, kaunsa slow bik raha hai, aur kisne kitna udhar liya hai — sab ek jagah.
                        </p>
                    </div>

                    {/* Clean Dashboard-Matched Mini Preview Card */}
                    <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900">Dukaan ka Live Overview</span>
                            <span className="text-[11px] font-semibold text-slate-400">Daily 9:00 AM Alert</span>
                        </div>

                        <div className="grid grid-cols-3 gap-2.5">
                            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-2.5">
                                <p className="text-[10px] font-semibold text-slate-500">Total Stock</p>
                                <p className="text-lg font-extrabold text-slate-900 mt-0.5 leading-none">12,840</p>
                                <p className="text-[10px] text-emerald-600 font-semibold mt-1">Active batches</p>
                            </div>
                            <div className="bg-rose-50/60 border border-rose-200/70 rounded-xl p-2.5">
                                <p className="text-[10px] font-semibold text-rose-700">Expiring Soon</p>
                                <p className="text-lg font-extrabold text-rose-600 mt-0.5 leading-none">14</p>
                                <p className="text-[10px] text-rose-500 font-semibold mt-1">Within 30 days</p>
                            </div>
                            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-2.5">
                                <p className="text-[10px] font-semibold text-slate-500">Pending Udhar</p>
                                <p className="text-lg font-extrabold text-slate-900 mt-0.5 leading-none">₹2,000</p>
                                <p className="text-[10px] text-blue-600 font-semibold mt-1">1-tap WhatsApp</p>
                            </div>
                        </div>

                        <div className="divide-y divide-slate-100 border-t border-slate-100 pt-1">
                            <div className="flex items-center justify-between py-2">
                                <div>
                                    <p className="text-xs font-bold text-slate-800 leading-none">Paracetamol 500mg</p>
                                    <p className="text-[10px] text-slate-400 mt-1">Medicine · Batch #BNo.7423 · 100 units</p>
                                </div>
                                <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200/80 text-amber-700 text-[10px] font-bold">
                                    22d left
                                </span>
                            </div>
                            <div className="flex items-center justify-between pt-2">
                                <div>
                                    <p className="text-xs font-bold text-slate-800 leading-none">Parle-G Family Pack</p>
                                    <p className="text-[10px] text-slate-400 mt-1">Grocery · Batch #AB-204 · 100 units</p>
                                </div>
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[10px] font-bold">
                                    In Stock
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Crisp 2x2 Feature Points */}
                    <div className="grid grid-cols-2 gap-x-5 gap-y-3">
                        <div className="flex items-start gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0 mt-0.5 shadow-2xs">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M18 20V10M12 20V4M6 20v-6" /></svg>
                            </div>
                            <div>
                                <h4 className="text-xs font-bold text-slate-900 leading-tight">Expire Se Pehle Alert</h4>
                                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Maal kharab hone se pehle bech do.</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0 mt-0.5 shadow-2xs">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 12 12 17 22 12" /><polyline points="2 17 12 22 22 17" /></svg>
                            </div>
                            <div>
                                <h4 className="text-xs font-bold text-slate-900 leading-tight">Udhar Ka Hisaab</h4>
                                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Kisne kitna liya, sab likha rahega.</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0 mt-0.5 shadow-2xs">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21.21 15.89A10 10 0 1 1 8 2.83" /><path d="M22 12A10 10 0 0 0 12 2v10z" /></svg>
                            </div>
                            <div>
                                <h4 className="text-xs font-bold text-slate-900 leading-tight">Aasan Hisaab</h4>
                                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Bina copy-kitaab ke phone se control.</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0 mt-0.5 shadow-2xs">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                            </div>
                            <div>
                                <h4 className="text-xs font-bold text-slate-900 leading-tight">Stock Smart Rakho</h4>
                                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Dukaan ka maal lean aur profit zyada.</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Desktop Footer */}
                <div className="hidden lg:flex relative z-10 text-[11px] text-slate-400 items-center gap-4 font-medium">
                    <span>● Stock Alert On Hai</span>
                    <span>● Expire Se Pehle Yaad Dilayega</span>
                </div>
            </div>

            {/* Right Column: Auth Form Area */}
            <div className="relative z-20 w-full max-w-md mx-auto lg:max-w-none lg:mx-0 lg:flex-1 lg:h-full lg:bg-white lg:flex lg:items-center lg:justify-center lg:px-10 xl:px-14 lg:overflow-y-auto">
                {isForgotView ? (
                    <div className="w-full lg:max-w-[380px]">
                        <ForgotPassword onBack={() => setIsForgotView(false)} />
                    </div>
                ) : (
                    <div key={formKey} className="w-full lg:max-w-[380px] bg-white text-slate-900 rounded-none p-0 shadow-none border-0 flex flex-col justify-between">

                        <div>
                            {isLoginView ? (
                                <>
                                    <div className="text-center lg:text-left mb-5 lg:mb-6">
                                        <h2 className="text-xl lg:text-2xl font-extrabold tracking-tight text-slate-900">Welcome Back!</h2>
                                        <p className="text-xs lg:text-sm text-slate-500 font-medium mt-0.5 lg:mt-1">Sign in to access your inventory dashboard</p>
                                    </div>

                                    <form key={`login-${formKey}`} onSubmit={handleLogin} autoComplete="off" className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1.5">Username</label>
                                            <input
                                                type="text"
                                                placeholder="Enter your username"
                                                value={loginUsername}
                                                onChange={(e) => setLoginUsername(e.target.value)}
                                                autoComplete="off"
                                                className="w-full px-3.5 py-3 lg:py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base lg:text-sm text-slate-800 font-medium focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-200 focus:bg-white transition-all"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
                                            <div className="relative">
                                                <input
                                                    type={showPassword ? "text" : "password"}
                                                    placeholder="Enter your password"
                                                    value={loginPassword}
                                                    onChange={(e) => setLoginPassword(e.target.value)}
                                                    autoComplete="new-password"
                                                    className="w-full px-3.5 py-3 lg:py-2.5 pr-11 bg-slate-50 border border-slate-200 rounded-xl text-base lg:text-sm text-slate-800 font-medium focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-200 focus:bg-white transition-all"
                                                />
                                                <button
                                                    type="button"
                                                    onMouseDown={(e) => e.preventDefault()}
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 focus:outline-none cursor-pointer"
                                                >
                                                    {showPassword ? (
                                                        <svg className="w-5 h-5 lg:w-4 lg:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                                    ) : (
                                                        <svg className="w-5 h-5 lg:w-4 lg:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                                                    )}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between text-xs pt-0.5">
                                            <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                                                <input type="checkbox" className="w-4 h-4 rounded accent-slate-900" />
                                                Remember me
                                            </label>
                                            <span
                                                onClick={() => setIsForgotView(true)}
                                                className="text-blue-600 font-bold hover:underline cursor-pointer"
                                            >
                                                Forgot password?
                                            </span>
                                        </div>

                                        <button type="submit" disabled={isLogin} className="w-full py-3.5 lg:py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-2 disabled:opacity-50">
                                            <span>{isLogin ? "Logging in..." : "Secure Login"}</span><span>→</span>
                                        </button>
                                    </form>

                                    <div className="mt-5 lg:mt-6 text-center">
                                        <p className="text-xs lg:text-sm text-slate-600 font-medium">
                                            Don't have an account?{" "}
                                            <span onClick={switchToSignup} className="text-blue-600 font-extrabold hover:underline cursor-pointer">
                                                Sign up
                                            </span>
                                        </p>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="text-center lg:text-left mb-4 lg:mb-5">
                                        <h2 className="text-xl lg:text-2xl font-extrabold tracking-tight text-slate-900">Create Account</h2>
                                        <p className="text-xs lg:text-sm text-slate-500 font-medium mt-0.5">Join to manage your inventory smarter</p>
                                    </div>

                                    <form key={`signup-${formKey}`} onSubmit={handleSignup} autoComplete="off" className="space-y-3">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                                            <input
                                                type="text" placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off"
                                                className="w-full px-3.5 py-2.5 lg:py-2 bg-slate-50 border border-slate-200 rounded-xl text-base lg:text-sm text-slate-800 font-medium focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-200 focus:bg-white transition-all"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">Username</label>
                                            <input
                                                type="text" placeholder="johndoe123" value={signupUsername} onChange={(e) => setSignupUsername(e.target.value)} autoComplete="off"
                                                className="w-full px-3.5 py-2.5 lg:py-2 bg-slate-50 border border-slate-200 rounded-xl text-base lg:text-sm text-slate-800 font-medium focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-200 focus:bg-white transition-all"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                                            <div className="relative">
                                                <input
                                                    type={showPassword ? "text" : "password"}
                                                    placeholder="Create strong password"
                                                    value={signupPassword}
                                                    onChange={handleSignupPasswordChange}
                                                    onBlur={handleSignupPasswordBlur}
                                                    autoComplete="new-password"
                                                    className={`w-full px-3.5 py-2.5 lg:py-2 pr-11 bg-slate-50 border rounded-xl text-base lg:text-sm text-slate-800 font-medium focus:outline-none focus:bg-white transition-all ${
                                                        passwordError
                                                            ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-100"
                                                            : "border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
                                                    }`}
                                                />
                                                <button
                                                    type="button"
                                                    onMouseDown={(e) => e.preventDefault()}
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 focus:outline-none cursor-pointer"
                                                >
                                                    {showPassword ? (
                                                        <svg className="w-5 h-5 lg:w-4 lg:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                                    ) : (
                                                        <svg className="w-5 h-5 lg:w-4 lg:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                                                    )}
                                                </button>
                                            </div>
                                            {passwordError && (
                                                <p className="text-[11px] text-red-500 font-semibold mt-1 leading-tight">
                                                    {passwordError}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                                            <div className="flex gap-2">
                                                <input
                                                    type="email" placeholder="john@example.com" value={email} onChange={(e) => setEmail(e.target.value)}
                                                    disabled={isOtpSent} autoComplete="off"
                                                    className="w-2/3 px-3.5 py-2.5 lg:py-2 bg-slate-50 border border-slate-200 rounded-xl text-base lg:text-sm text-slate-800 font-medium focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-200 focus:bg-white transition-all disabled:opacity-50"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={handleGetOtp}
                                                    disabled={isSendingOtp}
                                                    className="w-1/3 py-2.5 lg:py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-xs rounded-xl border border-slate-200 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                                                >
                                                    {isSendingOtp ? "Sending..." : (isOtpSent ? "Resend" : "Send OTP")}
                                                </button>
                                            </div>
                                        </div>

                                        {isOtpSent && (
                                            <>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-700 mb-1 mt-2">Verify OTP</label>
                                                    <input
                                                        type="text" placeholder="Enter 6-digit OTP" value={otp} onChange={(e) => setOtp(e.target.value)} autoComplete="off"
                                                        className="w-full px-3.5 py-2.5 lg:py-2 bg-slate-50 border border-slate-200 rounded-xl text-base lg:text-sm text-slate-800 font-bold tracking-widest focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-200 focus:bg-white transition-all"
                                                    />
                                                </div>

                                                <button type="submit" disabled={isSignUp} className="w-full py-3.5 lg:py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl shadow-sm transition-all cursor-pointer mt-2 disabled:opacity-50">
                                                    {isSignUp ? "Creating..." : "Create Account →"}
                                                </button>
                                            </>
                                        )}
                                    </form>

                                    <div className="mt-4 lg:mt-5 text-center">
                                        <p className="text-xs lg:text-sm text-slate-600 font-medium">
                                            Already have an account?{" "}
                                            <span onClick={switchToLogin} className="text-blue-600 font-extrabold hover:underline cursor-pointer">
                                                Login
                                            </span>
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}