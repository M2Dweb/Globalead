import React, { useState, useEffect } from 'react';
import { Phone, MessageCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

// 28/12: o telefone e o WhatsApp são ligações (<a>), para a medição dos contactos as reconhecer (Analytics.tsx)
const StickyCtaButton: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.pageYOffset > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
        setIsExpanded(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility);
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0 }}
          className="fixed bottom-6 right-6 z-50"
          data-contacto-flutuante
        >
          <div className="relative">
            {/* Main CTA Button */}
            <motion.button
              onClick={() => setIsExpanded(!isExpanded)}
              className="bg-white text-[#0d2233] border border-[#0d2233] hover:bg-[#79b2e9] hover:text-white hover:border-[#79b2e9] p-4 rounded-full shadow-lg transition-colors duration-300"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              {isExpanded ? <X className="h-6 w-6" /> : <Phone className="h-6 w-6" />}
            </motion.button>

            {/* Expanded Options */}
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="absolute bottom-16 right-0 bg-white rounded-lg shadow-xl p-4 min-w-48"
                >
                  <div className="space-y-3">
                    <a
                      href="tel:+351910647620"
                      onClick={() => setIsExpanded(false)}
                      className="flex items-center w-full text-left p-2 hover:bg-gray-50 rounded-lg transition-colors"
                    >
                      <Phone className="h-5 w-5 text-[#0d2233] mr-3" />
                      <div>
                        <div className="font-medium text-gray-900">Ligar Agora</div>
                        <div className="text-sm text-gray-500">910 647 620</div>
                      </div>
                    </a>

                    <a
                      href="https://wa.me/351910647620"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setIsExpanded(false)}
                      className="flex items-center w-full text-left p-2 hover:bg-gray-50 rounded-lg transition-colors"
                    >
                      <MessageCircle className="h-5 w-5 text-green-600 mr-3" />
                      <div>
                        <div className="font-medium text-gray-900">WhatsApp</div>
                        <div className="text-sm text-gray-500">Mensagem direta</div>
                      </div>
                    </a>

                    <Link
                      to="/contactos"
                      onClick={() => setIsExpanded(false)}
                      className="flex items-center w-full text-left p-2 hover:bg-gray-50 rounded-lg transition-colors"
                    >
                      <div className="h-5 w-5 bg-[#0d2233] rounded mr-3"></div>
                      <div>
                        <div className="font-medium text-gray-900">Contactos</div>
                        <div className="text-sm text-gray-500">Formulário</div>
                      </div>
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default StickyCtaButton;