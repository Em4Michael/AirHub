'use client';

import React from 'react';
import { X, Sun, Moon, CloudMoon } from 'lucide-react';
import { useTheme, ColorScheme, BackgroundMode, FontSize } from '@/context/ThemeContext';

interface ThemeCustomizationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const colorSchemes: { value: ColorScheme; color: string; label: string }[] = [
  { value: 'purple', color: '#5b46d9', label: 'Purple' },
  { value: 'yellow', color: '#a16207', label: 'Amber' },
  { value: 'red', color: '#cc1f4a', label: 'Red' },
  { value: 'green', color: '#047857', label: 'Green' },
  { value: 'blue', color: '#2563eb', label: 'Blue' },
];

const backgroundModes: { value: BackgroundMode; label: string; icon: React.ElementType }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dim', label: 'Dim', icon: CloudMoon },
  { value: 'dark', label: 'Lights Out', icon: Moon },
];

const fontSizes: { value: FontSize; label: string }[] = [
  { value: 'xs', label: 'Aa' },
  { value: 'sm', label: 'Aa' },
  { value: 'base', label: 'Aa' },
  { value: 'lg', label: 'Aa' },
  { value: 'xl', label: 'Aa' },
];

export const ThemeCustomizationModal: React.FC<ThemeCustomizationModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { config, setColorScheme, setBackgroundMode, setFontSize } = useTheme();

  if (!isOpen) return null;

  const currentFontIndex = fontSizes.findIndex(f => f.value === config.fontSize);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 animate-fade-in">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 backdrop-blur-md transition-all"
        style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
        onClick={onClose}
      />

      {/* Modal */}
      <div 
        className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-2xl sm:rounded-2xl shadow-2xl p-4 sm:p-6 animate-slide-in-up"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          color: 'var(--text-primary)',
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4 sm:mb-6">
          <div>
            <h2 className="text-lg sm:text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Customize your view
            </h2>
            <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
              Manage your font size, color and background
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg flex-shrink-0 transition-all hover:opacity-80"
            style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Font Size */}
        <div className="mb-4 sm:mb-6">
          <h3 className="text-sm font-bold mb-3 text-center" style={{ color: 'var(--text-primary)' }}>
            Font Size
          </h3>
          <div className="relative px-1 sm:px-4">
            <input
              type="range"
              min="0"
              max="4"
              value={currentFontIndex}
              onChange={(e) => setFontSize(fontSizes[parseInt(e.target.value)].value)}
              className="w-full h-2 rounded-full appearance-none cursor-pointer"
              style={{
                background: `linear-gradient(to right, var(--accent-color) 0%, var(--accent-color) ${(currentFontIndex / 4) * 100}%, var(--border-color) ${(currentFontIndex / 4) * 100}%, var(--border-color) 100%)`
              }}
            />
            <div className="flex justify-between items-end mt-2 px-1">
              {fontSizes.map((size, index) => (
                <span
                  key={size.value}
                  className="font-bold transition-all"
                  style={{ 
                    color: config.fontSize === size.value ? 'var(--accent-color)' : 'var(--text-muted)',
                    fontSize: index === 0 ? '0.75rem' :
                              index === 1 ? '0.875rem' :
                              index === 2 ? '1rem' :
                              index === 3 ? '1.125rem' : '1.25rem'
                  }}
                >
                  {size.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Color Scheme */}
        <div className="mb-4 sm:mb-6">
          <h3 className="text-sm font-bold mb-3 text-center" style={{ color: 'var(--text-primary)' }}>
            Color
          </h3>
          <div className="flex justify-center gap-4 sm:gap-5 py-1.5">
            {colorSchemes.map((scheme) => (
              <button
                key={scheme.value}
                onClick={() => setColorScheme(scheme.value)}
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-all ${
                  config.colorScheme === scheme.value
                    ? 'scale-110 shadow-lg'
                    : 'hover:scale-105'
                }`}
                style={{ 
                  backgroundColor: scheme.color,
                  boxShadow: config.colorScheme === scheme.value 
                    ? `0 0 0 4px var(--bg-secondary), 0 0 0 6px ${scheme.color}` 
                    : 'none'
                }}
                aria-label={`Select ${scheme.label} theme`}
              />
            ))}
          </div>
        </div>

        {/* Background Mode */}
        <div className="mb-4 sm:mb-6">
          <h3 className="text-sm font-bold mb-3 text-center" style={{ color: 'var(--text-primary)' }}>
            Background
          </h3>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {backgroundModes.map((mode) => {
              const Icon = mode.icon;
              const isActive = config.backgroundMode === mode.value;
              return (
                <button
                  key={mode.value}
                  onClick={() => setBackgroundMode(mode.value)}
                  className={`px-2 py-2.5 sm:py-3 rounded-xl border-2 transition-all ${
                    isActive ? '' : 'hover:opacity-80'
                  }`}
                  style={{
                    backgroundColor: isActive ? 'var(--accent-color)' : 'var(--bg-tertiary)',
                    borderColor: isActive ? 'var(--accent-color)' : 'var(--border-color)',
                    color: isActive ? 'white' : 'var(--text-primary)'
                  }}
                >
                  <div className="flex flex-col items-center gap-1.5">
                    <Icon className="w-5 h-5" />
                    <span className="text-xs sm:text-sm font-bold">{mode.label}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Close Button */}
        <div className="flex justify-center">
          <button 
            onClick={onClose} 
            className="w-full sm:w-auto px-8 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90"
            style={{ backgroundColor: 'var(--accent-color)' }}
          >
            Done
          </button>
        </div>
      </div>

      {/* Custom Slider Styles */}
      <style jsx>{`
        input[type="range"]::-webkit-slider-thumb {
          appearance: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: var(--accent-color);
          cursor: pointer;
          border: 3px solid white;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }

        input[type="range"]::-moz-range-thumb {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: var(--accent-color);
          cursor: pointer;
          border: 3px solid white;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }
      `}</style>
    </div>
  );
};