'use client';

import React, { useState } from 'react';
import { Palette } from 'lucide-react';
import { ThemeCustomizationModal } from '@/components/ui/ThemeCustomizationModal';

/** Opens the theme dialog. Lives in the navbar. */
export const ThemeToggleButton: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button onClick={() => setIsModalOpen(true)} className="shell-btn" aria-label="Customize theme" title="Customize theme">
        <Palette className="w-5 h-5" />
      </button>
      <ThemeCustomizationModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
};