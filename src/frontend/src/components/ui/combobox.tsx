"use client"

import * as React from "react"
import { Command as CommandPrimitive } from "cmdk"
import { Check, ChevronDown, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandInput,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

export interface ComboboxOption {
  value: string
  label: string
  description?: string
  icon?: React.ReactNode
  disabled?: boolean
}

export interface ComboboxProps {
  options?: ComboboxOption[]
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  className?: string
  triggerClassName?: string
  popoverClassName?: string
  disabled?: boolean
  clearable?: boolean
}

export function Combobox({
  options = [],
  value,
  onChange,
  placeholder = "Select an option...",
  searchPlaceholder = "Search...",
  emptyText = "No option found.",
  className,
  triggerClassName,
  popoverClassName,
  disabled = false,
  clearable = false,
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false)

  const selectedOption = React.useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  )

  const handleSelect = (currentValue: string) => {
    const newValue = currentValue === value ? "" : currentValue
    onChange?.(newValue)
    setOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange?.("")
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "h-10 w-full justify-between rounded-full border border-border bg-card px-4 py-2 text-[11px] font-medium text-foreground shadow-xs transition-colors hover:bg-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50",
            !selectedOption && "text-muted-foreground",
            triggerClassName,
            className
          )}
        >
          <span className="flex items-center gap-2 truncate">
            {selectedOption?.icon && (
              <span className="shrink-0">{selectedOption.icon}</span>
            )}
            <span className="truncate">
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          </span>
          <div className="flex items-center gap-1.5">
            {clearable && value && (
              <span
                role="button"
                tabIndex={0}
                onClick={handleClear}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    onChange?.("")
                  }
                }}
                className="rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </span>
            )}
            <ChevronDown className="size-4 shrink-0 text-muted-foreground opacity-70" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className={cn(
          "w-(--radix-popover-trigger-width) min-w-72 rounded-2xl border border-border bg-popover text-popover-foreground p-0 shadow-xl z-50",
          popoverClassName
        )}
      >
        <Command className="bg-popover text-popover-foreground rounded-2xl">
          <CommandInput placeholder={searchPlaceholder} className="h-9 text-[11px]" />
          <CommandPrimitive.List
            onWheel={(e) => e.stopPropagation()}
            className="max-h-56 overflow-y-auto custom-scrollbar p-1.5 focus:outline-none"
          >
            <CommandEmpty className="py-4 text-center text-[11px] text-muted-foreground">
              {emptyText}
            </CommandEmpty>
            <CommandPrimitive.Group className="p-0">
              {options.map((option) => {
                const isSelected = value === option.value
                return (
                  <CommandPrimitive.Item
                    key={option.value}
                    value={option.label}
                    disabled={option.disabled}
                    onSelect={() => handleSelect(option.value)}
                    className={cn(
                      "flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 mb-1 last:mb-0 text-[11px] transition-colors text-foreground data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
                      isSelected
                        ? "font-semibold bg-primary text-primary-foreground hover:bg-primary-hover"
                        : "hover:bg-primary/20 hover:text-foreground text-foreground"
                    )}
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      {option.icon && (
                        <span className="shrink-0 text-muted-foreground">
                          {option.icon}
                        </span>
                      )}
                      <div className="flex flex-col min-w-0">
                        <span className="truncate font-medium">{option.label}</span>
                        {option.description && (
                          <span
                            className={cn(
                              "truncate text-[10px] font-normal",
                              isSelected ? "text-primary-foreground/80" : "text-muted-foreground opacity-80"
                            )}
                          >
                            {option.description}
                          </span>
                        )}
                      </div>
                    </div>
                    <Check
                      className={cn(
                        "size-3.5 shrink-0 ml-2 transition-opacity",
                        isSelected ? "opacity-100 text-primary-foreground" : "opacity-0"
                      )}
                    />
                  </CommandPrimitive.Item>
                )
              })}
            </CommandPrimitive.Group>
          </CommandPrimitive.List>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

