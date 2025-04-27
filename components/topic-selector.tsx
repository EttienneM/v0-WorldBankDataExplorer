"use client"

import { useState, useMemo } from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { Topic } from "@/components/world-bank-explorer"

interface TopicSelectorProps {
  topics: Topic[]
  selectedTopic: Topic | null
  setSelectedTopic: (topic: Topic | null) => void
}

export function TopicSelector({ topics, selectedTopic, setSelectedTopic }: TopicSelectorProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")

  const filteredTopics = useMemo(() => {
    if (!search) return topics

    const searchLower = search.toLowerCase()
    return topics.filter(
      (topic) =>
        topic.value.toLowerCase().includes(searchLower) ||
        (topic.sourceNote && topic.sourceNote.toLowerCase().includes(searchLower)),
    )
  }, [topics, search])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between">
          {selectedTopic ? selectedTopic.value : "Select a topic..."}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start">
        <Command>
          <CommandInput placeholder="Search topics..." value={search} onValueChange={setSearch} />
          <CommandList>
            <CommandEmpty>No topics found.</CommandEmpty>
            <CommandGroup>
              <ScrollArea className="h-[300px]">
                {filteredTopics.map((topic) => (
                  <CommandItem
                    key={topic.id}
                    value={topic.id}
                    onSelect={() => {
                      setSelectedTopic(topic)
                      setOpen(false)
                    }}
                  >
                    <Check className={`mr-2 h-4 w-4 ${selectedTopic?.id === topic.id ? "opacity-100" : "opacity-0"}`} />
                    <div className="flex flex-col">
                      <span>{topic.value}</span>
                      {topic.sourceNote && (
                        <span className="text-xs text-muted-foreground line-clamp-1">{topic.sourceNote}</span>
                      )}
                    </div>
                  </CommandItem>
                ))}
              </ScrollArea>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
