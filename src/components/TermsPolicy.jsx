import React, { useState, useEffect } from 'react';

const TermsPolicy = () => {
  const [showModal, setShowModal] = useState(false);
  const [selectedTab, setSelectedTab] = useState('privacy');

  const sections = [
    {
      id: 'privacy',
      title: 'Privacy Policy',
      content: `
        <div className="space-y-4">
          <h3 className="font-semibold text-lg">Privacy Policy</h3>
          <p>Quick Cuts is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and protect your information.</p>
          
          <h4 className="font-semibold">1. Information We Collect</h4>
          <p>We collect information you provide directly to us, such as:</p>
          <ul className="list-disc pl-5">
            <li>Name and contact information</li>
            <li>Account credentials</li>
            <li>Salon details and booking preferences</li>
            <li>Payment information</li>
            <li>Communication records</li>
          </ul>
          
          <h4 className="font-semibold">2. How We Use Your Information</h4>
          <p>We use your information to:</p>
          <ul className="list-disc pl-5">
            <li>Provide and improve our services</li>
            <li>Process transactions</li>
            <li>Send you updates and promotional materials</li>
            <li>Analyze usage patterns</li>
            <li>Comply with legal obligations</li>
          </ul>
          
          <h4 className="font-semibold">3. Data Security</h4>
          <p>We implement appropriate technical and organizational measures to protect your personal data against unauthorized access, alteration, disclosure, or destruction.</p>
          
          <h4 className="font-semibold">4. Third-Party Sharing</h4>
          <p>We do not sell, trade, or rent your personal information to third parties. We may share data with service providers who assist us in operating our website and conducting our business.</p>
          
          <h4 className="font-semibold">5. Cookies</h4>
          <p>We use cookies to enhance your experience. You can control cookie settings through your browser preferences.</p>
          
          <h4 className="font-semibold">6. Contact Us</h4>
          <p>If you have questions about this Privacy Policy, please contact us at: <strong>support@quickcuts.shop</strong></p>
        </div>
      `,
    },
    {
      id: 'terms',
      title: 'Terms of Service',
      content: `
        <div className="space-y-4">
          <h3 className="font-semibold text-lg">Terms of Service</h3>
          <p>Welcome to Quick Cuts. These Terms of Service govern your use of our platform and services.</p>
          
          <h4 className="font-semibold">1. Acceptance of Terms</h4>
          <p>By accessing and using Quick Cuts, you accept and agree to be bound by the terms and provision of this agreement.</p>
          
          <h4 className="font-semibold">2. Use License</h4>
          <p>Permission is granted to temporarily download one copy of the materials on Quick Cuts' platform for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:</p>
          <ul className="list-disc pl-5">
            <li>Modify or copy the materials</li>
            <li>Use the materials for any commercial purpose or for any public display</li>
            <li>Attempt to decompile or reverse engineer any software contained on the platform</li>
            <li>Remove any copyright or other proprietary notations from the materials</li>
            <li>Transfer the materials to another person or "mirror" the materials on any other server</li>
          </ul>
          
          <h4 className="font-semibold">3. Disclaimer</h4>
          <p>The materials on Quick Cuts' platform are provided on an 'as is' basis. Quick Cuts makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including, without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.</p>
          
          <h4 className="font-semibold">4. Limitations</h4>
          <p>In no event shall Quick Cuts or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use the materials on Quick Cuts' platform.</p>
          
          <h4 className="font-semibold">5. Accuracy of Materials</h4>
          <p>The materials appearing on Quick Cuts' platform could include technical, typographical, or photographic errors. Quick Cuts does not warrant that any of the materials on its platform are accurate, complete, or current.</p>
          
          <h4 className="font-semibold">6. Links</h4>
          <p>Quick Cuts has not reviewed all of the sites linked to its platform and is not responsible for the contents of any such linked site. The inclusion of any link does not imply endorsement by Quick Cuts of the site. Use of any such linked website is at the user's own risk.</p>
          
          <h4 className="font-semibold">7. Modifications</h4>
          <p>Quick Cuts may revise these terms of service for its platform at any time without notice. By using this platform, you are agreeing to be bound by the then current version of these terms of service.</p>
          
          <h4 className="font-semibold">8. Governing Law</h4>
          <p>These terms and conditions are governed by and construed in accordance with the laws of India, and you irrevocably submit to the exclusive jurisdiction of the courts in that location.</p>
          
          <h4 className="font-semibold">9. Contact Information</h4>
          <p>If you have any questions about these Terms of Service, please contact us at: <strong>support@quickcuts.shop</strong></p>
        </div>
      `,
    },
  ];

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="text-sm text-slate-600 hover:text-slate-900 transition"
      >
        Terms & Privacy
      </button>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="relative max-h-[80vh] w-full max-w-2xl overflow-auto rounded-2xl bg-white shadow-xl">
            {/* Header */}
            <div className="sticky top-0 border-b border-slate-200 bg-white px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Terms & Privacy</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-500 hover:text-slate-700 transition text-2xl"
              >
                ×
              </button>
            </div>

            {/* Tabs */}
            <div className="border-b border-slate-200 bg-slate-50 px-6 flex gap-4">
              {sections.map((section) => (
                <button
                  key={section.id}
                  onClick={() => setSelectedTab(section.id)}
                  className={`px-4 py-3 font-medium transition ${
                    selectedTab === section.id
                      ? 'border-b-2 border-[#6d4ad3] text-[#6d4ad3]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {section.title}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="px-6 py-6 prose prose-sm max-w-none">
              {sections
                .filter((s) => s.id === selectedTab)
                .map((section) => (
                  <div
                    key={section.id}
                    className="space-y-4 text-slate-700"
                  >
                    <h3 className="font-semibold text-lg text-slate-900">
                      {section.title}
                    </h3>
                    <div
                      className="space-y-3 text-sm leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: section.content }}
                    />
                  </div>
                ))}
            </div>

            {/* Footer */}
            <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 flex gap-3 justify-between items-center">
              <p className="text-xs text-slate-600">
                Questions? Contact us at{' '}
                <a
                  href="mailto:support@quickcuts.shop"
                  className="font-semibold text-[#6d4ad3] hover:underline"
                >
                  support@quickcuts.shop
                </a>
              </p>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-full bg-[#6d4ad3] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3d8cd8] transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default TermsPolicy;
