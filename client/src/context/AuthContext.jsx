import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        apiRequest("/auth/me")
            .then((data) => setUser(data.user))
            .catch(() => setUser(null))
            .finally(() => setLoading(false));
    }, []);

    async function login(email, password) {
        const data = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password }),
        });

        setUser(data.user);
        return data.user;
    }

    async function register(fullName, email, password, messSlug) {
        const data = await apiRequest("/auth/register", {
            method: "POST",
            body: JSON.stringify({ fullName, email, password, messSlug }),
        });

        setUser(data.user);
        return data.user;
    }

    async function logout() {
        await apiRequest("/auth/logout", {
            method: "POST",
        });

        setUser(null);
    }

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}