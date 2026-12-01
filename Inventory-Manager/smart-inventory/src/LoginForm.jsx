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

            {/* Left Column: Mobile Header (untouched) + Minimal Desktop Panel */}
            <div className="relative z-10 w-full lg:w-[60%] xl:w-[62%] lg:h-full lg:bg-slate-50/70 lg:border-r lg:border-slate-200/70 flex flex-col justify-center lg:justify-between py-1 lg:px-14 xl:px-20 lg:py-10">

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

                {/* Desktop Minimal Brand */}
                <div className="hidden lg:flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                            <line x1="12" y1="22.08" x2="12" y2="12" />
                        </svg>
                    </div>
                    <span className="text-sm font-bold tracking-tight text-slate-900">
                        Smart Inventory <span className="text-blue-600">Manager</span>
                    </span>
                </div>

                {/* Desktop Center: Clean Image + Crisp Headline Only */}
                <div className="hidden lg:flex flex-col gap-6 my-auto w-full max-w-lg mx-auto">
                    <div className="w-full h-56 xl:h-64 rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm bg-white">
                        <img
                            src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?q=80&w=1600&auto=format&fit=crop"
                            alt="Smart Inventory"
                            className="w-full h-full object-cover"
                        />
                    </div>

                    <div className="space-y-2">
                        <h1 className="text-2xl xl:text-3xl font-extrabold tracking-tight leading-snug text-slate-900">
                            Maal kharab hone se pehle pata chalega.
                        </h1>
                        <p className="text-sm text-slate-500 leading-relaxed">
                            Expiry alerts, batch tracking aur dukaan ka hisaab — bina kisi jhanjhat ke.
                        </p>
                    </div>
                </div>

                {/* Empty Spacer to keep center balanced with clean whitespace */}
                <div className="hidden lg:block h-4"></div>
            </div>

            {/* Right Column: Clean Auth Form Area */}
            <div className="relative z-20 w-full max-w-md mx-auto lg:max-w-none lg:mx-0 lg:w-[40%] xl:w-[38%] lg:h-full lg:bg-white lg:flex lg:items-center lg:justify-center lg:px-10 xl:px-14 lg:overflow-y-auto">
                {isForgotView ? (
                    <div className="w-full lg:max-w-85">
                        <ForgotPassword onBack={() => setIsForgotView(false)} />
                    </div>
                ) : (
                    <div key={formKey} className="w-full lg:max-w-85 bg-white text-slate-900 rounded-none p-0 shadow-none border-0 flex flex-col justify-between">
                        <div>
                            {isLoginView ? (
                                <>
                                    <div className="text-center lg:text-left mb-5 lg:mb-7">
                                        <h2 className="text-xl lg:text-2xl font-extrabold tracking-tight text-slate-900">Welcome back</h2>
                                        <p className="text-xs lg:text-sm text-slate-500 font-medium mt-1">Sign in to access your inventory dashboard</p>
                                    </div>

                                    <form key={`login-${formKey}`} onSubmit={handleLogin} autoComplete="off" className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Username</label>
                                            <input
                                                type="text"
                                                placeholder="Enter your username"
                                                value={loginUsername}
                                                onChange={(e) => setLoginUsername(e.target.value)}
                                                autoComplete="off"
                                                className="w-full px-3.5 py-3 lg:py-2.5 bg-slate-50 lg:bg-white border border-slate-200 rounded-xl text-base lg:text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                                            <div className="relative">
                                                <input
                                                    type={showPassword ? "text" : "password"}
                                                    placeholder="Enter your password"
                                                    value={loginPassword}
                                                    onChange={(e) => setLoginPassword(e.target.value)}
                                                    autoComplete="new-password"
                                                    className="w-full px-3.5 py-3 lg:py-2.5 pr-11 bg-slate-50 lg:bg-white border border-slate-200 rounded-xl text-base lg:text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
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
                                            <label className="flex items-center gap-2 font-medium text-slate-600 cursor-pointer">
                                                <input type="checkbox" className="w-4 h-4 rounded accent-slate-900" />
                                                Remember me
                                            </label>
                                            <span
                                                onClick={() => setIsForgotView(true)}
                                                className="text-blue-600 font-semibold hover:underline cursor-pointer"
                                            >
                                                Forgot password?
                                            </span>
                                        </div>

                                        <button type="submit" disabled={isLogin} className="w-full py-3.5 lg:py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-2 disabled:opacity-50">
                                            <span>{isLogin ? "Logging in..." : "Secure Login"}</span><span>→</span>
                                        </button>
                                    </form>

                                    <div className="mt-5 lg:mt-6 text-center">
                                        <p className="text-xs lg:text-sm text-slate-500 font-medium">
                                            Don&apos;t have an account?{" "}
                                            <span onClick={switchToSignup} className="text-slate-900 font-bold hover:underline cursor-pointer">
                                                Sign up
                                            </span>
                                        </p>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="text-center lg:text-left mb-4 lg:mb-6">
                                        <h2 className="text-xl lg:text-2xl font-extrabold tracking-tight text-slate-900">Create account</h2>
                                        <p className="text-xs lg:text-sm text-slate-500 font-medium mt-1">Join to manage your inventory smarter</p>
                                    </div>

                                    <form key={`signup-${formKey}`} onSubmit={handleSignup} autoComplete="off" className="space-y-3">
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                                            <input
                                                type="text"
                                                placeholder="John Doe"
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                autoComplete="off"
                                                className="w-full px-3.5 py-2.5 lg:py-2 bg-slate-50 lg:bg-white border border-slate-200 rounded-xl text-base lg:text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
                                            <input
                                                type="text"
                                                placeholder="johndoe123"
                                                value={signupUsername}
                                                onChange={(e) => setSignupUsername(e.target.value)}
                                                autoComplete="off"
                                                className="w-full px-3.5 py-2.5 lg:py-2 bg-slate-50 lg:bg-white border border-slate-200 rounded-xl text-base lg:text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                                            <div className="relative">
                                                <input
                                                    type={showPassword ? "text" : "password"}
                                                    placeholder="Create strong password"
                                                    value={signupPassword}
                                                    onChange={handleSignupPasswordChange}
                                                    onBlur={handleSignupPasswordBlur}
                                                    autoComplete="new-password"
                                                    className={`w-full px-3.5 py-2.5 lg:py-2 pr-11 bg-slate-50 lg:bg-white border rounded-xl text-base lg:text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none transition-all ${
                                                        passwordError
                                                            ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-100"
                                                            : "border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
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
                                            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                                            <div className="flex gap-2">
                                                <input
                                                    type="email"
                                                    placeholder="john@example.com"
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    disabled={isOtpSent}
                                                    autoComplete="off"
                                                    className="w-2/3 px-3.5 py-2.5 lg:py-2 bg-slate-50 lg:bg-white border border-slate-200 rounded-xl text-base lg:text-sm text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all disabled:opacity-50"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={handleGetOtp}
                                                    disabled={isSendingOtp}
                                                    className="w-1/3 py-2.5 lg:py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 font-semibold text-xs rounded-xl border border-slate-200 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                                                >
                                                    {isSendingOtp ? "Sending..." : (isOtpSent ? "Resend" : "Send OTP")}
                                                </button>
                                            </div>
                                        </div>

                                        {isOtpSent && (
                                            <>
                                                <div>
                                                    <label className="block text-xs font-semibold text-slate-700 mb-1 mt-2">Verify OTP</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Enter 6-digit OTP"
                                                        value={otp}
                                                        onChange={(e) => setOtp(e.target.value)}
                                                        autoComplete="off"
                                                        className="w-full px-3.5 py-2.5 lg:py-2 bg-slate-50 lg:bg-white border border-slate-200 rounded-xl text-base lg:text-sm text-slate-900 font-bold tracking-widest focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                                                    />
                                                </div>

                                                <button type="submit" disabled={isSignUp} className="w-full py-3.5 lg:py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl shadow-xs transition-all cursor-pointer mt-2 disabled:opacity-50">
                                                    {isSignUp ? "Creating..." : "Create Account →"}
                                                </button>
                                            </>
                                        )}
                                    </form>

                                    <div className="mt-4 lg:mt-5 text-center">
                                        <p className="text-xs lg:text-sm text-slate-500 font-medium">
                                            Already have an account?{" "}
                                            <span onClick={switchToLogin} className="text-slate-900 font-bold hover:underline cursor-pointer">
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