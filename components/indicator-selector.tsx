"use client"

import type React from "react"

import { useState, useMemo } from "react"
import { Check, ChevronsUpDown, X, Loader2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { Indicator } from "@/components/world-bank-explorer"

interface IndicatorSelectorProps {
  indicators: Indicator[]
  selectedIndicators: Indicator[]
  setSelectedIndicators: (indicators: Indicator[]) => void
  loading?: boolean
}

export function IndicatorSelector({
  indicators,
  selectedIndicators,
  setSelectedIndicators,
  loading = false,
}: IndicatorSelectorProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")

  const filteredIndicators = useMemo(() => {
    if (!search) return indicators

    const searchLower = search.toLowerCase().trim()
    return indicators.filter(
      (indicator) =>
        indicator.name.toLowerCase().includes(searchLower) ||
        indicator.id.toLowerCase().includes(searchLower) ||
        (indicator.sourceNote && indicator.sourceNote.toLowerCase().includes(searchLower)),
    )
  }, [indicators, search])

  const toggleIndicator = (indicator: Indicator) => {
    const isSelected = selectedIndicators.some((i) => i.id === indicator.id)

    if (isSelected) {
      setSelectedIndicators(selectedIndicators.filter((i) => i.id !== indicator.id))
    } else {
      setSelectedIndicators([...selectedIndicators, indicator])
    }
  }

  const removeIndicator = (indicatorId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedIndicators(selectedIndicators.filter((i) => i.id !== indicatorId))
  }

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between">
            {selectedIndicators.length > 0
              ? `${selectedIndicators.length} indicators selected`
              : loading
                ? "Loading indicators..."
                : "Select indicators..."}
            {loading ? (
              <Loader2 className="ml-2 h-4 w-4 animate-spin" />
            ) : (
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command>
            <CommandInput placeholder="Search indicators by name or ID..." value={search} onValueChange={setSearch} />
            <CommandList>
              <CommandEmpty>{loading ? "Loading indicators..." : "No indicators found."}</CommandEmpty>
              <CommandGroup>
                <ScrollArea className="h-[300px]">
                  {loading ? (
                    <div className="flex items-center justify-center p-4">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      <span>Loading indicators...</span>
                    </div>
                  ) : (
                    filteredIndicators.map((indicator) => (
                      <CommandItem key={indicator.id} value={indicator.id} onSelect={() => toggleIndicator(indicator)}>
                        <Check
                          className={`mr-2 h-4 w-4 ${
                            selectedIndicators.some((i) => i.id === indicator.id) ? "opacity-100" : "opacity-0"
                          }`}
                        />
                        <div className="flex flex-col">
                          <span className="line-clamp-1">{indicator.name}</span>
                          <span className="text-xs text-muted-foreground">{indicator.id}</span>
                          {indicator.sourceNote && (
                            <span className="text-xs text-muted-foreground line-clamp-1">{indicator.sourceNote}</span>
                          )}
                        </div>
                      </CommandItem>
                    ))
                  )}
                </ScrollArea>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selectedIndicators.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {selectedIndicators.map((indicator) => (
            <Badge key={indicator.id} variant="secondary" className="flex items-center gap-1">
              <span className="line-clamp-1 max-w-[300px]">{indicator.name}</span>
              <X className="h-3 w-3 cursor-pointer flex-shrink-0" onClick={(e) => removeIndicator(indicator.id, e)} />
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
