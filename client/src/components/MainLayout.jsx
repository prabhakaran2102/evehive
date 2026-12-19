import { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import PageTransition from './PageTransition';
import { Toaster } from 'react-hot-toast';

const MainLayout = () => {
    const location = useLocation();
    const mainRef = useRef(null);
    const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

    useEffect(() => {
        if (mainRef.current) {
            mainRef.current.scrollTop = 0;
        }
    }, [location.pathname]);

    if (isAuthPage) {
        return (
            <>
                <Toaster
                    position="top-right"
                    toastOptions={{
                        style: {
                            background: 'rgba(30, 41, 59, 0.8)',
                            color: '#fff',
                            backdropFilter: 'blur(10px)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            borderRadius: '16px',
                        }
                    }}
                />
                <PageTransition>
                    <Outlet />
                </PageTransition>
            </>
        );
    }

    return (
        <div className="flex bg-slate-900 min-h-screen relative overflow-x-hidden">
            <Toaster
                position="top-right"
                toastOptions={{
                    style: {
                        background: 'rgba(30, 41, 59, 0.8)',
                        color: '#fff',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '16px',
                    }
                }}
            />
            {/* Navbar is FIXED to viewport - never moves during scroll */}
            <Navbar />

            <main ref={mainRef} className="flex-1 ml-64 h-screen overflow-y-auto scroll-smooth">
                <PageTransition>
                    <Outlet />
                </PageTransition>
            </main>
        </div>
    );
};

export default MainLayout;
