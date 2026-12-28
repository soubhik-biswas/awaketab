'use client';

import * as React from 'react';
import {
  Copy,
  Ellipsis,
  History,
  Info,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Square,
  Sun,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';

import { AppMark, Mark, type TAppMarkState } from '@/components/brand/mark';
import { Sign } from '@/components/daylight/sign';
import { WindowLight } from '@/components/daylight/window-light';
import { SegmentedControl } from '@/components/product/segmented-control';
import { StatusAlert } from '@/components/product/status-alert';
import { StatusPill } from '@/components/product/status-pill';
import { showToast } from '@/components/product/toasts';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Alert, AlertAction, AlertClose, AlertDescription } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Kbd } from '@/components/ui/kbd';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { endsLine, formatDuration, formatFullDate, formatFullDateTime, formatTime } from '@/lib/format';

const STATES: { state: TAppMarkState; words: string }[] = [
  { state: 'idle', words: 'Not keeping awake' },
  { state: 'starting', words: 'Asking the browser…' },
  { state: 'running', words: 'Awake · until 12:26 PM' },
  { state: 'fallback', words: 'Awake with a hidden video' },
  { state: 'paused', words: 'Paused · 38 min left' },
  { state: 'needsyou', words: 'Tap to keep going' },
  { state: 'blocked', words: 'Not awake · battery saver is on' },
  { state: 'unsupported', words: 'No wake lock in this browser' },
  { state: 'ended', words: 'Time’s up · it slept at 12:26 PM' },
];

const BUTTONS = [
  { variant: 'default', label: 'Keep awake' },
  { variant: 'secondary', label: 'Add 15 min' },
  { variant: 'ghost', label: 'Recents' },
  { variant: 'destructive', label: 'Clear history' },
  { variant: 'link', label: 'How it works' },
] as const;

function Board({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col items-start gap-6 border-t border-line pt-8">
      <h2 className="m-0 type-heading">{title}</h2>
      {children}
    </section>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex max-w-full flex-wrap items-center gap-4">{children}</div>;
}

function Field({ id, label, help, children }: { id: string; label: string; help?: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full max-w-90 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      <span id={`${id}-help`} className="min-h-5.5 type-small text-ink-2">
        {help}
      </span>
    </div>
  );
}

function ThemeBar() {
  const { theme, setTheme } = useTheme();
  return (
    <SegmentedControl
      aria-label="Gallery theme"
      className="w-full max-w-100"
      value={theme ?? 'system'}
      onValueChange={setTheme}
      options={[
        { value: 'system', label: 'Auto' },
        { value: 'light', label: 'Light' },
        { value: 'dark', label: 'Dark' },
        { value: 'oled', label: 'OLED' },
      ]}
    />
  );
}

function ButtonsBoard() {
  const [busy, setBusy] = React.useState(false);
  const start = () => {
    setBusy(true);
    window.setTimeout(() => setBusy(false), 2500);
  };
  return (
    <Board title="Buttons">
      {BUTTONS.map(({ variant, label }) => (
        <Row key={variant}>
          <Button variant={variant} size="lg">
            {label}
          </Button>
          <Button variant={variant} size="md">
            {variant === 'destructive' ? <Trash2 aria-hidden="true" /> : null}
            {label}
          </Button>
          <Button variant={variant}>{label}</Button>
          <Button variant={variant} disabled>
            {label}
          </Button>
        </Row>
      ))}
      <Row>
        <Button size="lg" loading={busy} onClick={start}>
          <Play className="fill-current" aria-hidden="true" />
          {busy ? 'Starting…' : 'Keep awake · 1 h'}
        </Button>
        <Button variant="secondary" size="lg">
          <Square className="fill-current" aria-hidden="true" />
          Stop
        </Button>
        <Button variant="ghost" aria-pressed="true">
          <Settings aria-hidden="true" />
          Settings
        </Button>
        <Button variant="ghost" size="icon" aria-label="Close">
          <X aria-hidden="true" />
        </Button>
        <Button variant="secondary" size="icon" aria-label="Pause">
          <Pause className="fill-current" aria-hidden="true" />
        </Button>
      </Row>
    </Board>
  );
}

function ChoicesBoard() {
  const [volume, setVolume] = React.useState([40]);
  return (
    <Board title="Choices">
      <ToggleGroup type="single" variant="segment" defaultValue="12" aria-label="Clock">
        <ToggleGroupItem value="12">12 hours</ToggleGroupItem>
        <ToggleGroupItem value="24">24 hours</ToggleGroupItem>
        <ToggleGroupItem value="none" disabled>
          No clock
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup type="single" variant="chip" defaultValue="all" aria-label="Faces">
        <ToggleGroupItem value="all">All, 75 faces</ToggleGroupItem>
        <ToggleGroupItem value="digital">Digital</ToggleGroupItem>
        <ToggleGroupItem value="analog">Analog</ToggleGroupItem>
        <ToggleGroupItem value="gone" disabled>
          Favourites
        </ToggleGroupItem>
      </ToggleGroup>
      <Tabs defaultValue="faces" className="w-full max-w-140">
        <TabsList aria-label="Mood">
          <TabsTrigger value="faces">Faces</TabsTrigger>
          <TabsTrigger value="background">Background</TabsTrigger>
          <TabsTrigger value="sound">Sound</TabsTrigger>
          <TabsTrigger value="off" disabled>
            Off
          </TabsTrigger>
        </TabsList>
        <TabsContent value="faces">The clock on the wall.</TabsContent>
        <TabsContent value="background">What is outside the window.</TabsContent>
        <TabsContent value="sound">What the room sounds like.</TabsContent>
      </Tabs>
      <div className="w-full max-w-110">
        {['Keep controls visible', 'One-key shortcuts'].map((name, i) => (
          <Label key={name} className="min-h-15 justify-between gap-4 border-t border-line type-body font-semibold">
            {name}
            <Switch defaultChecked={i === 0} />
          </Label>
        ))}
        <Label className="min-h-15 justify-between gap-4 border-t border-line type-body font-semibold text-ink-2">
          Not available here
          <Switch disabled />
        </Label>
      </div>
      <Row>
        <Label className="min-h-11 gap-3 type-body">
          <Checkbox defaultChecked /> Ring at the end
        </Label>
        <Label className="min-h-11 gap-3 type-body">
          <Checkbox disabled /> Not available
        </Label>
        <RadioGroup defaultValue="a" aria-label="Start with" className="flex flex-wrap gap-4">
          <Label className="min-h-11 gap-3 type-body">
            <RadioGroupItem value="a" /> Last length
          </Label>
          <Label className="min-h-11 gap-3 type-body">
            <RadioGroupItem value="b" /> No end
          </Label>
        </RadioGroup>
      </Row>
      <div className="flex w-full max-w-110 flex-col">
        <span className="flex justify-between type-small font-semibold">
          <span id="gallery-volume">Volume</span>
          <span>{volume[0]}%</span>
        </span>
        <Slider value={volume} onValueChange={setVolume} step={5} aria-labelledby="gallery-volume" />
        <Slider value={[60]} disabled aria-label="Volume, not available" />
      </div>
    </Board>
  );
}

function FieldsBoard() {
  return (
    <Board title="Fields">
      <div className="grid w-full gap-x-8 gap-y-3 min-[900px]:grid-cols-3">
        <Field id="g-rest" label="End time or length" help="Ends at 12:26 PM · 1 h">
          <Input id="g-rest" aria-describedby="g-rest-help" placeholder="11:30 AM, or 1 h 25 min" />
        </Field>
        <Field id="g-bad" label="Error" help="That is not a time. Try 11:30 AM.">
          <Input id="g-bad" aria-invalid="true" aria-describedby="g-bad-help" defaultValue="25:99" />
        </Field>
        <Field id="g-off" label="Not available" help="Stop the session to change this.">
          <Input id="g-off" disabled aria-describedby="g-off-help" defaultValue="1 h" />
        </Field>
        <Field id="g-read" label="Read only">
          <Input id="g-read" readOnly defaultValue="https://awaketab.com/45-minutes" />
        </Field>
        <Field id="g-native" label="Language">
          <NativeSelect id="g-native" defaultValue="en">
            <NativeSelectOption value="en">English</NativeSelectOption>
            <NativeSelectOption value="de">Deutsch</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field id="g-select" label="Select">
          <Select defaultValue="ring">
            <SelectTrigger id="g-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ring">Ring</SelectItem>
              <SelectItem value="moon">Moon phase</SelectItem>
              <SelectItem value="flip" disabled>
                Flip
              </SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field id="g-note" label="Note">
          <Textarea id="g-note" placeholder="What happened?" />
        </Field>
      </div>
    </Board>
  );
}

function MessagesBoard() {
  return (
    <Board title="Status and messages">
      <Row>
        {STATES.map(({ state, words }) => (
          <StatusPill key={state} state={state} label={words} />
        ))}
      </Row>
      <div className="flex w-full max-w-180 flex-col gap-4">
        <Alert variant="blocked" role="group">
          <Sign state="blocked" />
          <AlertDescription>
            <b>Your screen may still sleep.</b> Battery saver is on, so the browser said no.
          </AlertDescription>
          <AlertAction>
            <Button>Try again</Button>
          </AlertAction>
        </Alert>
        <Alert variant="info" role="group">
          <Info aria-hidden="true" />
          <AlertDescription>
            <b>A new version is ready.</b> Your session carries on after a reload.
          </AlertDescription>
          <AlertAction>
            <Button variant="secondary">Reload</Button>
          </AlertAction>
          <AlertClose label="Close" />
        </Alert>
      </div>
      <div className="w-full max-w-105">
        <StatusAlert
          role="group"
          variant="paused"
          title="We could not reach the server"
          action={{ label: 'Try again', onClick: () => undefined }}
        >
          The timer keeps working without it.
        </StatusAlert>
      </div>
      <Row>
        <Button
          variant="secondary"
          onClick={() =>
            showToast({
              tone: 'success',
              title: 'Awake until 12:41 PM',
              actionLabel: 'Undo',
              onAction: () => undefined,
            })
          }
        >
          Short message with Undo
        </Button>
        <Button
          variant="secondary"
          onClick={() => showToast({ tone: 'error', title: 'The browser blocked the window.' })}
        >
          Message that stays
        </Button>
        <Button variant="secondary" onClick={() => toast('Link copied')}>
          Plain message
        </Button>
      </Row>
    </Board>
  );
}

function OverlaysBoard() {
  const [search, setSearch] = React.useState(false);
  return (
    <Board title="Panels, dialogs and menus">
      <Row>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="secondary">Panel</Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Settings</SheetTitle>
              <SheetDescription>24 px from the edges of the window.</SheetDescription>
            </SheetHeader>
          </SheetContent>
        </Sheet>
        <Drawer>
          <DrawerTrigger asChild>
            <Button variant="secondary">Phone sheet</Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Choose a length</DrawerTitle>
              <DrawerDescription>It can be dragged down.</DrawerDescription>
            </DrawerHeader>
          </DrawerContent>
        </Drawer>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="secondary">Dialog</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rename this screen</DialogTitle>
              <DialogDescription>The name shows on your other screens.</DialogDescription>
            </DialogHeader>
            <Input aria-label="Name" defaultValue="Kitchen" />
            <DialogFooter showCloseButton />
          </DialogContent>
        </Dialog>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">
              <Trash2 aria-hidden="true" />
              Clear history
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Clear 12 sessions?</AlertDialogTitle>
              <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep history</AlertDialogCancel>
              <AlertDialogAction variant="destructive">
                <Trash2 aria-hidden="true" />
                Clear
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="More">
              <Ellipsis aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>
              <Copy aria-hidden="true" />
              Copy the link
              <DropdownMenuShortcut>C</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuCheckboxItem checked>Show seconds</DropdownMenuCheckboxItem>
            <DropdownMenuItem disabled>
              <Plus aria-hidden="true" />
              Not available
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">
              <Trash2 aria-hidden="true" />
              Remove
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="secondary">Popover</Button>
          </PopoverTrigger>
          <PopoverContent>
            <PopoverTitle>Tuesday</PopoverTitle>
            <PopoverDescription>2 h 10 min</PopoverDescription>
          </PopoverContent>
        </Popover>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost">
              <History aria-hidden="true" />
              Recents
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            Recents <Kbd>R</Kbd>
          </TooltipContent>
        </Tooltip>
        <Button variant="ghost" onClick={() => setSearch(true)}>
          <Search aria-hidden="true" />
          Search
          <Kbd>⌘K</Kbd>
        </Button>
      </Row>
      <CommandDialog
        open={search}
        onOpenChange={setSearch}
        title="Search"
        description="Find a time, a face or a setting"
      >
        <CommandInput placeholder="A time, a face or a setting" />
        <CommandList>
          <CommandEmpty>Nothing found. Try a time, a face or a setting.</CommandEmpty>
          <CommandGroup heading="Start">
            <CommandItem>
              <Play aria-hidden="true" />
              Keep awake for 1 hour
              <CommandShortcut>Ends at 12:26 PM</CommandShortcut>
            </CommandItem>
            <CommandItem disabled>
              <Pause aria-hidden="true" />
              Pause
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Look">
            <CommandItem>
              <Sun aria-hidden="true" />
              Light theme
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </Board>
  );
}

function ReadingBoard() {
  return (
    <Board title="Reading parts, loading and progress">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#">Help</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>The screen still sleeps</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <Table label="What works where" className="min-w-130">
        <TableHeader>
          <TableRow>
            <TableHead>Browser</TableHead>
            <TableHead>Wake lock</TableHead>
            <TableHead>What to do</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableHead scope="row">Chrome</TableHead>
            <TableCell>Yes</TableCell>
            <TableCell>Nothing</TableCell>
          </TableRow>
          <TableRow>
            <TableHead scope="row">An old browser</TableHead>
            <TableCell>No</TableCell>
            <TableCell>Tap once, so a hidden video can start</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <Accordion type="single" collapsible defaultValue="a" className="w-full max-w-190">
        <AccordionItem value="a">
          <AccordionTrigger>Does it work with the lid closed?</AccordionTrigger>
          <AccordionContent>No. A closed laptop sleeps, whatever a web page asks for.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>Does it use more battery?</AccordionTrigger>
          <AccordionContent>Yes, because the screen stays on.</AccordionContent>
        </AccordionItem>
      </Accordion>
      <Row>
        <Badge>New</Badge>
        <Badge variant="awake">
          <Sign state="running" />
          Awake
        </Badge>
        <Badge variant="paused">
          <TriangleAlert aria-hidden="true" />
          Needs a tap
        </Badge>
        <Badge variant="outline">Outline</Badge>
      </Row>
      <div className="grid w-full gap-6 min-[900px]:grid-cols-3">
        <Card>
          <CardTitle>Card</CardTitle>
          <CardDescription>On a sheet, with a line around it.</CardDescription>
        </Card>
        <Card variant="muted">
          <CardTitle>Note</CardTitle>
          <CardDescription>For limits and warnings only.</CardDescription>
        </Card>
        <div aria-busy="true" className="flex flex-col gap-3">
          <Skeleton className="h-24 rounded-panel" />
          <Skeleton className="h-4 w-2/3" />
          <Progress value={64} aria-label="Reading the file" />
        </div>
      </div>
    </Board>
  );
}

function BrandBoard() {
  return (
    <Board title="Mark and name">
      <Row>
        <span className="light flex rounded-panel bg-sheet p-6">
          <Mark size={48} tone="light" lockup="horizontal" />
        </span>
        <span className="dark flex rounded-panel bg-sheet p-6">
          <Mark size={48} tone="dark" lockup="horizontal" />
        </span>
        <span className="light flex rounded-panel bg-action p-6">
          <Mark size={48} tone="mono-white" lockup="stacked" />
        </span>
      </Row>
      <Row>
        {STATES.map(({ state }) => (
          <span key={state} className="flex flex-col gap-1">
            <AppMark state={state} />
            <span className="type-caption text-ink-2">{state}</span>
          </span>
        ))}
      </Row>
    </Board>
  );
}

function FormatBoard() {
  const now = new Date(2026, 9, 29, 11, 4, 0);
  const late = new Date(2026, 9, 29, 23, 40, 0);
  return (
    <Board title="Time and date">
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0 type-small">
        <li>Time: {formatTime(now)}</li>
        <li>Time, 24 hours: {formatTime(late, 'en', 24)}</li>
        <li>Time in German: {formatTime(now, 'de')}</li>
        <li>Length: {formatDuration(3900)}</li>
        <li>Ends: {endsLine(2292, now)}</li>
        <li>Ends after midnight: {endsLine(2292, late)}</li>
        <li>Date: {formatFullDate(new Date(2026, 9, 31))}</li>
        <li>Date and time: {formatFullDateTime(now)}</li>
      </ul>
    </Board>
  );
}

export function ComponentGallery() {
  return (
    <main className="min-h-dvh bg-sheet text-ink [--hole:var(--sheet)]">
      <header className="relative overflow-hidden bg-wall">
        <WindowLight p={0.36} />
        <div className="relative mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-6 px-5 py-14 min-[600px]:px-10 min-[1200px]:px-24">
          <h1 className="m-0 type-title">Components</h1>
          <ThemeBar />
        </div>
      </header>
      <div className="mx-auto flex max-w-[1440px] flex-col gap-14 px-5 py-14 min-[600px]:px-10 min-[1200px]:px-24">
        <ButtonsBoard />
        <ChoicesBoard />
        <FieldsBoard />
        <MessagesBoard />
        <OverlaysBoard />
        <ReadingBoard />
        <BrandBoard />
        <FormatBoard />
      </div>
    </main>
  );
}
