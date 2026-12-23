import React from 'react';
import { useText } from '@/text/TextContext';

export const OrganizationSchema: React.FC = () => {
  const { description } = useText();
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Puff Puff Dev",
    "url": "https://puffpuff.dev/",
    "logo": "https://puffpuff.dev/logo.png",
    "sameAs": [
      "https://github.com/puffpuffdev",
      "https://linkedin.com/company/puffpuffdev"
    ],
    "description": description
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
};
