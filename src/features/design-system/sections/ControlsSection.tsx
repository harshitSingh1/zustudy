import { Bell, BookOpen, Calendar, Search, Settings, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input, InputGroup } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormDescription, FormMessage } from '@/components/ui/form-message';
import { PasswordInput } from '@/components/ui/password-input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { SearchInput } from '@/components/ui/search-input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ShowcaseSection } from '@/features/design-system/components/ShowcaseSection';

const variants = ['primary', 'secondary', 'outline', 'ghost', 'destructive', 'link', 'gaming', 'achievement'] as const;
const sizes = ['xs', 'sm', 'default', 'lg'] as const;
const badgeVariants = ['default', 'primary', 'secondary', 'success', 'warning', 'danger', 'achievement', 'outline', 'gaming'] as const;
const cardVariants = ['default', 'elevated', 'interactive', 'highlighted', 'glass', 'achievement', 'minimal'] as const;

const viewOptions: { value: 'day' | 'week' | 'month'; label: string; icon: LucideIcon }[] = [
  { value: 'day', label: 'Day', icon: Calendar },
  { value: 'week', label: 'Week', icon: BookOpen },
  { value: 'month', label: 'Month', icon: Settings },
];

export function ControlsSection() {
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'day' | 'week' | 'month'>('week');
  const [subject, setSubject] = useState('physics');
  const [notify, setNotify] = useState(true);
  const [remember, setRemember] = useState(false);
  const [plan, setPlan] = useState('daily');
  const [notes, setNotes] = useState('');

  return (
    <div className="flex flex-col gap-12">
      <ShowcaseSection id="buttons" title="Buttons" description="Variants, sizes, icons and loading states. Each target is at least 44px on touch screens.">
        <div className="flex flex-wrap items-center gap-3">
          {variants.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {sizes.map((size) => (
            <Button key={size} size={size} variant="secondary">
              Size {size}
            </Button>
          ))}
          <Button leadingIcon={<Bell className="size-4" aria-hidden="true" />}>With icon</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <Button size="icon" variant="outline" aria-label="Settings">
            <Settings className="size-5" aria-hidden="true" />
          </Button>
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="cards-badges" title="Cards and badges" description="Card surfaces stay quiet by default. Gradients appear only on highlighted moments.">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {cardVariants.map((variant) => (
            <Card key={variant} variant={variant} className="flex flex-col gap-3">
              <CardHeader>
                <CardTitle className="text-base">{variant}</CardTitle>
                <CardDescription>Card variant for {variant} surfaces.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="primary">Subject</Badge>
                </div>
              </CardContent>
              <CardFooter className="p-0">
                <Button size="sm" variant="ghost">
                  Open
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {badgeVariants.map((variant) => (
            <Badge key={variant} variant={variant}>
              {variant}
            </Badge>
          ))}
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="inputs" title="Inputs" description="Fields share one style. Errors use color and an icon with text, never color alone.">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card variant="minimal" className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="showcase-name">Full name</Label>
              <Input id="showcase-name" placeholder="Aarav Sharma" aria-describedby="showcase-name-help" />
              <FormDescription id="showcase-name-help">Shown on your profile and leaderboards.</FormDescription>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="showcase-email">Email</Label>
              <Input id="showcase-email" type="email" invalid defaultValue="not-an-email" aria-describedby="showcase-email-error" />
              <FormMessage id="showcase-email-error">Enter an email address like name@example.com.</FormMessage>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="showcase-password">Password</Label>
              <PasswordInput id="showcase-password" placeholder="At least 8 characters" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="showcase-icon">Search with icon</Label>
              <InputGroup id="showcase-icon" leadingIcon={<Search className="size-4" />} placeholder="Subject or topic" />
            </div>
          </Card>
          <Card variant="minimal" className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="showcase-search">Search topics</Label>
              <SearchInput
                id="showcase-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onClear={() => setSearch('')}
                placeholder="Search topics"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="showcase-notes">Notes</Label>
              <Textarea
                id="showcase-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Write a short reflection"
              />
            </div>
          </Card>
        </div>
      </ShowcaseSection>

      <ShowcaseSection id="selection" title="Selection controls" description="Keyboard-first controls with visible focus, labels and state.">
        <div className="grid gap-6 lg:grid-cols-3">
          <Card variant="minimal" className="flex flex-col gap-4">
            <p className="text-sm font-semibold text-foreground">Checkbox and switch</p>
            <div className="flex items-center gap-3">
              <Checkbox id="showcase-check" checked={remember} onCheckedChange={(value) => setRemember(value === true)} />
              <Label htmlFor="showcase-check">Remember this device</Label>
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="showcase-switch">Daily reminders</Label>
              <Switch id="showcase-switch" checked={notify} onCheckedChange={setNotify} />
            </div>
          </Card>
          <Card variant="minimal" className="flex flex-col gap-4">
            <p className="text-sm font-semibold text-foreground">Radio group</p>
            <RadioGroup value={plan} onValueChange={setPlan} aria-label="Study plan">
              {['daily', 'weekly', 'exam'].map((value) => (
                <div key={value} className="flex items-center gap-3">
                  <RadioGroupItem id={`plan-${value}`} value={value} />
                  <Label htmlFor={`plan-${value}`} className="capitalize">
                    {value}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </Card>
          <Card variant="minimal" className="flex flex-col gap-4">
            <p className="text-sm font-semibold text-foreground">Select and segmented control</p>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger aria-label="Subject">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="physics">Physics</SelectItem>
                <SelectItem value="chemistry">Chemistry</SelectItem>
                <SelectItem value="biology">Biology</SelectItem>
              </SelectContent>
            </Select>
            <SegmentedControl options={viewOptions} value={view} onValueChange={setView} label="Timetable view" />
          </Card>
        </div>
      </ShowcaseSection>
    </div>
  );
}
