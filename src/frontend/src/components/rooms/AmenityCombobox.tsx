// frontend/src/components/rooms/AmenityCombobox.tsx
'use client';

import React, { useState, useMemo } from 'react';
import {
  Wifi,
  Tv,
  AirVent,
  Refrigerator,
  Building,
  WashingMachine,
  Bath,
  Sun,
  Shield,
  Coffee,
  Tag,
  Check,
  BedDouble,
  Utensils,
  Car,
  Flame,
  Waves,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useAmenitiesQuery } from '@/hooks/rooms/useRoomTypes';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';

export interface StandardAmenityOption {
  id: string;
  name: string;
  iconName: string;
}

export const PRESET_AMENITIES: StandardAmenityOption[] = [
  { id: 'wifi', name: 'Wifi', iconName: 'wifi' },
  { id: 'tv', name: 'TV', iconName: 'tv' },
  { id: 'air_conditioner', name: 'Air Conditioner', iconName: 'air-vent' },
  { id: 'refrigerator', name: 'Refrigerator', iconName: 'refrigerator' },
  { id: 'city_view', name: 'City view', iconName: 'building' },
  { id: 'washing_machine', name: 'washing machine', iconName: 'washing-machine' },
  { id: 'safe', name: 'Safe', iconName: 'safe' },
  { id: 'desk', name: 'Desk', iconName: 'desk' },
  { id: 'balcony', name: 'Balcony', iconName: 'sun' },
  { id: 'bathtub', name: 'Bathtub', iconName: 'bath' },
  { id: 'coffee', name: 'Coffee Maker', iconName: 'coffee' },
];

export function getAmenityIcon(nameOrIcon: string, className = 'w-4 h-4') {
  if (!nameOrIcon) return <Tag className={className} />;
  const norm = nameOrIcon.toLowerCase().trim().replace(/[\s_-]+/g, '');

  if (norm.includes('wifi') || norm.includes('wi-fi')) return <Wifi className={className} />;
  if (norm.includes('tv') || norm.includes('television')) return <Tv className={className} />;
  if (
    norm.includes('airvent') ||
    norm.includes('ac') ||
    norm.includes('aircondition') ||
    norm.includes('vent')
  )
    return <AirVent className={className} />;
  if (norm.includes('refrigerat') || norm.includes('fridge') || norm.includes('mini'))
    return <Refrigerator className={className} />;
  if (
    norm.includes('city') ||
    norm.includes('building') ||
    norm.includes('view') ||
    norm.includes('palm')
  )
    return <Building className={className} />;
  if (norm.includes('wash') || norm.includes('laundry'))
    return <WashingMachine className={className} />;
  if (
    norm.includes('bath') ||
    norm.includes('tub') ||
    norm.includes('jacuzzi') ||
    norm.includes('shower')
  )
    return <Bath className={className} />;
  if (norm.includes('balcony') || norm.includes('terrace') || norm.includes('sun'))
    return <Sun className={className} />;
  if (norm.includes('safe') || norm.includes('shield') || norm.includes('lock'))
    return <Shield className={className} />;
  if (norm.includes('coffee') || norm.includes('tea') || norm.includes('kettle'))
    return <Coffee className={className} />;
  if (norm.includes('bed') || norm.includes('king') || norm.includes('queen'))
    return <BedDouble className={className} />;
  if (
    norm.includes('kitchen') ||
    norm.includes('food') ||
    norm.includes('dining') ||
    norm.includes('utensil')
  )
    return <Utensils className={className} />;
  if (norm.includes('parking') || norm.includes('car') || norm.includes('garage'))
    return <Car className={className} />;
  if (norm.includes('heat') || norm.includes('fire'))
    return <Flame className={className} />;
  if (
    norm.includes('pool') ||
    norm.includes('wave') ||
    norm.includes('swim') ||
    norm.includes('sea')
  )
    return <Waves className={className} />;
  if (norm.includes('check'))
    return <Check className={className} />;

  return <Tag className={className} />;
}

interface AmenityComboboxProps {
  selectedAmenities: string[];
  onChange: (amenities: string[]) => void;
}

export function AmenityCombobox({ selectedAmenities, onChange }: AmenityComboboxProps) {
  const t = useTranslations('RoomTypes');
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [customAmenityInput, setCustomAmenityInput] = useState('');
  const [isAddingCustom, setIsAddingCustom] = useState(false);

  // Live amenity catalogue query
  const { data: catalogueResponse } = useAmenitiesQuery({ includeInactive: false });

  const availableAmenities = useMemo<StandardAmenityOption[]>(() => {
    if (catalogueResponse?.data && catalogueResponse.data.length > 0) {
      return catalogueResponse.data.map((item) => ({
        id: String(item.id || item.key),
        name: item.label,
        iconName: item.icon,
      }));
    }
    return PRESET_AMENITIES;
  }, [catalogueResponse]);

  const handleToggle = (name: string) => {
    if (selectedAmenities.includes(name)) {
      onChange(selectedAmenities.filter((a) => a !== name));
    } else {
      onChange([...selectedAmenities, name]);
    }
  };

  const handleRemove = (name: string) => {
    onChange(selectedAmenities.filter((a) => a !== name));
  };

  const handleAddDirect = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;

    if (!selectedAmenities.includes(trimmed)) {
      onChange([...selectedAmenities, trimmed]);
    }
    setSearch('');
    setCustomAmenityInput('');
    setIsAddingCustom(false);
  };

  const filteredPresets = availableAmenities.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  const isExactMatch = availableAmenities.some(
    (item) => item.name.toLowerCase() === search.trim().toLowerCase()
  );

  const canQuickAddSearch =
    search.trim().length > 0 &&
    !isExactMatch &&
    !selectedAmenities.map((a) => a.toLowerCase()).includes(search.trim().toLowerCase());

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Selected Chips & Trigger Row */}
      <div className="flex flex-wrap items-center gap-2">
        {selectedAmenities.map((amenity) => (
          <div
            key={amenity}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white dark:bg-card border border-border rounded-full text-xs font-medium text-foreground shadow-2xs transition-all hover:border-border/80"
          >
            <span className="text-foreground">{getAmenityIcon(amenity, 'w-3.5 h-3.5')}</span>
            <span>{amenity}</span>
            <button
              type="button"
              onClick={() => handleRemove(amenity)}
              className="ml-0.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label={`Remove ${amenity}`}
            >
              <X size={13} strokeWidth={2.5} />
            </button>
          </div>
        ))}

        {/* Add / Search Amenities Trigger via Radix Popover */}
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white dark:bg-card border border-border rounded-full text-xs font-medium text-muted-foreground hover:text-foreground hover:border-foreground/40 shadow-2xs transition-all cursor-pointer"
            >
              <Search size={14} className="text-muted-foreground" />
              <span>{t('searchAmenities')}</span>
              <Plus
                size={14}
                className={`transition-transform duration-200 ${isOpen ? 'rotate-45' : ''}`}
              />
            </button>
          </PopoverTrigger>

          <PopoverContent
            align="start"
            side="bottom"
            sideOffset={8}
            collisionPadding={16}
            className="w-72 sm:w-80 bg-white dark:bg-card border border-border rounded-2xl shadow-2xl p-3 z-50 font-poppins text-foreground"
          >
            {/* Search input */}
            <div className="relative mb-2">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="text"
                placeholder={t('searchAmenities')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (canQuickAddSearch) {
                      handleAddDirect(search);
                    } else if (filteredPresets.length > 0) {
                      handleToggle(filteredPresets[0].name);
                      setSearch('');
                    }
                  }
                }}
                className="w-full h-8 pl-8 pr-3 bg-secondary/50 border border-border rounded-full text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
                autoFocus
              />
            </div>

            {/* Quick Add Search Term Action when typing custom term */}
            {canQuickAddSearch && (
              <button
                type="button"
                onClick={() => handleAddDirect(search)}
                className="w-full mb-1.5 flex items-center justify-between px-3 py-2 bg-primary/10 hover:bg-primary/20 text-primary-foreground border border-primary/30 rounded-xl text-xs font-medium transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 truncate">
                  <Plus size={14} className="shrink-0" />
                  <span className="truncate">Add &quot;{search.trim()}&quot;</span>
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0 font-mono">↵ Enter</span>
              </button>
            )}

            {/* Standard Catalogue Options List */}
            <div className="max-h-48 overflow-y-auto flex flex-col gap-0.5 py-1 scrollbar-hide">
              {filteredPresets.map((item) => {
                const isSelected = selectedAmenities.includes(item.name);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleToggle(item.name)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary/15 text-foreground font-semibold'
                        : 'text-foreground hover:bg-secondary/70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-foreground">
                        {getAmenityIcon(item.iconName || item.name, 'w-4 h-4')}
                      </span>
                      <span>{item.name}</span>
                    </div>
                    {isSelected && (
                      <Check size={14} className="text-primary-foreground stroke-[2.5]" />
                    )}
                  </button>
                );
              })}

              {filteredPresets.length === 0 && !canQuickAddSearch && !isAddingCustom && (
                <div className="py-2 text-center text-xs text-muted-foreground">
                  {t('noRoomTypesFound')}
                </div>
              )}
            </div>

            {/* Custom Amenity Adder Footer */}
            <div className="pt-2 mt-1 border-t border-border/50">
              {isAddingCustom ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder={t('enterCustomAmenity')}
                    value={customAmenityInput}
                    onChange={(e) => setCustomAmenityInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddDirect(customAmenityInput);
                      }
                    }}
                    className="flex-1 h-8 px-3 bg-secondary/50 border border-border rounded-full text-xs text-foreground outline-none focus:border-primary"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => handleAddDirect(customAmenityInput)}
                    disabled={!customAmenityInput.trim()}
                    className="h-8 px-3 bg-primary hover:bg-primary-hover disabled:opacity-50 text-primary-foreground font-medium text-xs rounded-full cursor-pointer transition-colors"
                  >
                    <Plus size={14} strokeWidth={2.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingCustom(false)}
                    className="h-8 w-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-full"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingCustom(true);
                    setCustomAmenityInput(search);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl transition-colors cursor-pointer"
                >
                  <Plus size={14} strokeWidth={2.5} />
                  <span>{t('otherCustomAmenity')}</span>
                </button>
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
