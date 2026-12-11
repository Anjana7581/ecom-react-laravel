import React from 'react';
import { useParams } from 'react-router-dom';

export default function Page() {
    const { slug = '' } = useParams();

    const title = slug
        .split('-')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');

    return (
        <main className="o-wrap">
            <div className="o-pagehead">
                <h1>{title || 'Information'}</h1>
            </div>
            <p>Please contact our customer support for more information.</p>
        </main>
    );
}
