'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function DiagnosticButtonLink() {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <div className="fixed top-4 left-4 z-50">
            <Link
                href="/notification-diagnostic"
                className={`flex items-center justify-center w-10 h-10 ${isHovered ? 'w-auto px-3' : ''
                    } bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg transition-all duration-300`}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            >
                {isHovered ? 'Diagnostic Notifications' : '🔔'}
            </Link>
        </div>
    );
}
