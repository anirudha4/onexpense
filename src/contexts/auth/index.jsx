import React, { createContext } from 'react'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { useImmerReducer } from 'use-immer';
import { useAuthState } from 'react-firebase-hooks/auth';

import { auth } from '@reducers';
import { authCreators } from '@actions';
import { authentication, gProvider } from '@config/firebase';
import { redirectTo } from '@utils/redirect';
import { PATHS } from '@config/constants';
import Loader from '@components/app/AppLoader';

// initial state
const initialState = {
    isLoggedIn: false,
    isLoggingIn: false,
    error: null
}

// 
export const AuthContext = createContext();

const AuthProvider = ({ children }) => {
    const [state, dispatch] = useImmerReducer(auth, initialState);

    const [user, isLoading] = useAuthState(authentication, {
        onUserChanged: (user) => user ? dispatch(authCreators.authSuccess()) : dispatch(authCreators.authLogout())
    });

    // handlers
    const login = async () => {
        try {
            dispatch(authCreators.authRequest());
            const response = await signInWithPopup(authentication, gProvider);
            dispatch(authCreators.authSuccess(response.user));
            pendo.track("user_logged_in_google", {
                auth_method: "google",
                is_new_user: response._tokenResponse?.isNewUser ? "true" : "false"
            });
            redirectTo(PATHS.APP);
        } catch (err) {
            pendo.track("auth_failed", {
                auth_method: "google",
                error_code: err.code,
                form_type: "login"
            });
            dispatch(authCreators.authError(err.code));
        }
    }

    const standardLogin = async (email, password) => {
        try {
            dispatch(authCreators.authRequest());
            const response = await signInWithEmailAndPassword(authentication, email, password);
            dispatch(authCreators.authSuccess(response.user));
            pendo.track("user_logged_in", {
                auth_method: "email",
                email_domain: email.split("@")[1] || "unknown"
            });
            redirectTo(PATHS.APP);
        } catch (err) {
            pendo.track("auth_failed", {
                auth_method: "email",
                error_code: err.code,
                form_type: "login"
            });
            dispatch(authCreators.authError(err.code));
        }
    }
    const register = async (email, password) => {
        try {
            dispatch(authCreators.authRequest());
            const response = await createUserWithEmailAndPassword(authentication, email, password);
            dispatch(authCreators.authSuccess(response.user));
            pendo.track("user_registered", {
                auth_method: "email",
                email_domain: email.split("@")[1] || "unknown"
            });
            redirectTo(PATHS.APP);
        } catch (err) {
            pendo.track("auth_failed", {
                auth_method: "email",
                error_code: err.code,
                form_type: "register"
            });
            dispatch(authCreators.authError(err.code));
        }
    }

    const logout = () => {
        pendo.track("user_logged_out");
        return signOut(authentication);
    };

    const values = {
        ...state,
        isLoading,
        user,
        login,
        standardLogin,
        register,
        logout
    }
    if (isLoading) {
        return (
            <Loader />
        )
    }
    return (
        <AuthContext.Provider value={values}>
            {children}
        </AuthContext.Provider>
    )
}

export default AuthProvider