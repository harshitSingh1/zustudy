import { Bell, ChevronDown, Settings, User } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ShowcaseSection } from '@/features/design-system/components/ShowcaseSection';

export function OverlaySection() {
  const [showBadges, setShowBadges] = useState(true);
  const [showProgress, setShowProgress] = useState(false);

  return (
    <div className="flex flex-col gap-12">
      <ShowcaseSection id="dialog" title="Dialog" description="Focus moves into the dialog, Escape closes it, and focus returns to the trigger.">
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Open dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete this plan?</DialogTitle>
                <DialogDescription>This removes the plan and its sessions from your timetable. You can undo this for a few seconds.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="ghost">Keep plan</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button variant="destructive">Delete plan</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">Large dialog</Button>
            </DialogTrigger>
            <DialogContent size="lg">
              <DialogHeader>
                <DialogTitle>Session details</DialogTitle>
                <DialogDescription>Wide dialogs suit detail views. On phones they become a bottom sheet.</DialogDescription>
              </DialogHeader>
              <Separator />
              <p className="text-sm leading-6 text-foreground-soft">Content scrolls inside the dialog when it is taller than the viewport.</p>
            </DialogContent>
          </Dialog>
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="drawer" title="Drawer" description="Side and bottom sheets for secondary panels. Escape and the close button both dismiss.">
        <div className="flex flex-wrap gap-3">
          <Drawer>
            <DrawerTrigger asChild>
              <Button variant="outline">Right drawer</Button>
            </DrawerTrigger>
            <DrawerContent side="right">
              <DrawerTitle className="heading-card">Filters</DrawerTitle>
              <DrawerDescription className="text-sm leading-6 text-foreground-soft">Narrow the list by subject and status.</DrawerDescription>
            </DrawerContent>
          </Drawer>
          <Drawer>
            <DrawerTrigger asChild>
              <Button variant="outline">Bottom sheet</Button>
            </DrawerTrigger>
            <DrawerContent side="bottom">
              <DrawerTitle className="heading-card">Quick add</DrawerTitle>
              <DrawerDescription className="text-sm leading-6 text-foreground-soft">Add a task without leaving your current screen.</DrawerDescription>
            </DrawerContent>
          </Drawer>
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="menus" title="Dropdown and popover" description="Menus use roving focus. Arrow keys move between items.">
        <div className="flex flex-wrap items-start gap-6">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" trailingIcon={<ChevronDown className="size-4" aria-hidden="true" />}>
                Account
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Signed in</DropdownMenuLabel>
              <DropdownMenuItem>
                <User aria-hidden="true" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Settings aria-hidden="true" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked={showBadges} onCheckedChange={setShowBadges}>
                Show badges
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem checked={showProgress} onCheckedChange={setShowProgress}>
                Show progress
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" leadingIcon={<Bell className="size-4" aria-hidden="true" />}>
                Reminders
              </Button>
            </PopoverTrigger>
            <PopoverContent>
              <div className="flex flex-col gap-2">
                <p className="text-sm font-semibold text-foreground">Next reminder</p>
                <p className="text-sm leading-6 text-foreground-soft">Chemistry revision starts at 7:00 PM today.</p>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="tabs-tooltip" title="Tabs and tooltip" description="Tabs switch views with arrow keys. Tooltips add context to icon-only actions.">
        <Tabs defaultValue="overview">
          <TabsList aria-label="Subject sections">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="tests">Tests</TabsTrigger>
          </TabsList>
          <TabsContent value="overview">
            <Card variant="minimal">
              <p className="text-sm leading-6 text-foreground-soft">Overview of this subject, including upcoming sessions.</p>
            </Card>
          </TabsContent>
          <TabsContent value="notes">
            <Card variant="minimal">
              <p className="text-sm leading-6 text-foreground-soft">Notes you saved for this subject.</p>
            </Card>
          </TabsContent>
          <TabsContent value="tests">
            <Card variant="minimal">
              <p className="text-sm leading-6 text-foreground-soft">Mock tests and results.</p>
            </Card>
          </TabsContent>
        </Tabs>
        <div className="flex items-center gap-3">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant="outline" aria-label="Open settings">
                <Settings className="size-5" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Settings</TooltipContent>
          </Tooltip>
        </div>
      </ShowcaseSection>
    </div>
  );
}
