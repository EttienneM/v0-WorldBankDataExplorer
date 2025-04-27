"use client"

import type React from "react"

import { useState } from "react"
import { Check, ChevronsUpDown, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { Country } from "@/components/world-bank-explorer"

interface CountrySelectorProps {
  countries: Country[]
  selectedCountries: Country[]
  setSelectedCountries: (countries: Country[]) => void
}

export function CountrySelector({ countries, selectedCountries, setSelectedCountries }: CountrySelectorProps) {
  const [open, setOpen] = useState(false)
  const [inputValue, setInputValue] = useState("")

  const toggleCountry = (country: Country) => {
    const isSelected = selectedCountries.some((c) => c.id === country.id)

    if (isSelected) {
      setSelectedCountries(selectedCountries.filter((c) => c.id !== country.id))
    } else {
      setSelectedCountries([...selectedCountries, country])
    }
  }

  const removeCountry = (countryId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedCountries(selectedCountries.filter((c) => c.id !== countryId))
  }

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between">
            {selectedCountries.length > 0 ? `${selectedCountries.length} countries selected` : "Select countries..."}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput placeholder="Search countries..." value={inputValue} onValueChange={setInputValue} />
            <CommandList>
              <CommandEmpty>No countries found.</CommandEmpty>
              <CommandGroup>
                <ScrollArea className="h-[300px]">
                  {countries
                    .filter((country) => {
                      if (!inputValue) return true

                      const search = inputValue.toLowerCase().trim()
                      return (
                        country.name.toLowerCase().includes(search) ||
                        country.region.value.toLowerCase().includes(search)
                      )
                    })
                    .map((country) => (
                      <CommandItem key={country.id} value={country.name} onSelect={() => toggleCountry(country)}>
                        <Check
                          className={`mr-2 h-4 w-4 ${
                            selectedCountries.some((c) => c.id === country.id) ? "opacity-100" : "opacity-0"
                          }`}
                        />
                        <span className="flex-1">{country.name}</span>
                        <span className="text-xs text-muted-foreground">{country.region.value}</span>
                      </CommandItem>
                    ))}
                </ScrollArea>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selectedCountries.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {selectedCountries.map((country) => (
            <Badge key={country.id} variant="secondary" className="flex items-center gap-1">
              {country.name}
              <X className="h-3 w-3 cursor-pointer" onClick={(e) => removeCountry(country.id, e)} />
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
