/**
 * @kition/tessera/ui: Kition Tessera's components for professional editors. Base controls (buttons,
 * menus, dialogs, number fields), professional controls (ribbon, dock and floating panels, color
 * picker and wheel, curves, histogram, level meter, timecode, transport, keyframes), and the
 * workspace layout. Styled only through theme tokens (`@kition/tessera/tokens`); import
 * `@kition/tessera/ui/styles.css` once.
 *
 * Components ask the editor around them for strings and element states through `StringsProvider`
 * and `ElementsProvider` (see `context.tsx`); without them they draw in English with every element
 * shown.
 */
export {
  createStrings,
  Element,
  ElementsContext,
  ElementsProvider,
  StringsContext,
  StringsProvider,
  TESSERA_CATALOGS,
  useElements,
  useStrings,
  withTesseraStrings,
  type Catalog,
  type Elements,
  type ElementState,
  type ExtrasKind,
  type Strings,
  type StringsProviderProps,
} from './context'
export type { IconComponent } from './icon'
export * from './ui'
export { ColumnHeader, columnLayout, type ColumnHeaderProps, type ListColumn, type ListSort } from './ColumnHeader'
export { ListBox, SuggestionList, TreeView, renameStem, type ListBoxProps, type ListDragEnd, type ListDropOver, type ListDropPosition, type ListDropTarget, type ListGroup, type ListHandle, type ListPointerDrag, type ListPointerDragOptions, type ListRow, type ListSelectHow, type SuggestionEvent, type SuggestionListHandle, type SuggestionListProps, type TreeViewProps } from './List'
export { Scrollbar, type ScrollbarProps } from './Scrollbar'
export { GradientStops, gradientCss, type GradientStop, type GradientStopsProps } from './GradientStops'
export {
  Card,
  CardContent,
  CardHeader,
  Disclosure,
  Field,
  PasswordInput,
  Select,
  TextInput,
  Textarea,
  useAutoSize,
  type AutoSize,
  type DisclosureProps,
  type FieldProps,
  type PasswordInputProps,
  type SelectProps,
  type TextInputProps,
  type TextareaProps,
  type TypingUndoProps,
} from './forms'
export {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
  Badge,
  ConfirmProvider,
  Modal,
  ModalBody,
  ModalClose,
  ModalCloseButton,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
  Popover,
  PopoverAnchor,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  Sheet,
  Switch,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  useConfirm,
  type ConfirmFn,
  type ConfirmOptions,
  type ModalContentProps,
  type ModalProps,
  type ModalSize,
  type PopoverContentProps,
  type SheetProps,
  type SwitchProps,
} from './overlays'
export { useDialogFocus, useDismissableLayer, useMediaQuery, useOnClickOutside } from './hooks'
export { ReferencePointPicker, type ReferencePoint, type ReferencePointPickerProps } from './ReferencePointPicker'
export { NumberField, parseNumberExpression, type NumberExpressionOptions, type NumberFieldBinding, type NumberFieldData, type NumberFieldEntry, type NumberFieldHandle, type NumberFieldProps, type NumberFieldRelative } from './NumberField'
export { BarSeparator, Checkbox, Choice, Hint, Segmented, type CheckboxProps, type ChoiceProps, type Segment, type SegmentedProps } from './BarControls'
export { Radio, RadioGroup, type RadioGroupProps, type RadioOption, type RadioProps } from './Radio'
export { Slider, type SliderProps } from './Slider'
export { DropPanel, useDropPanelClose } from './DropPanel'
export { NoticeCard, type NoticeCardAction, type NoticeCardPlacement, type NoticeCardProps } from './NoticeCard'
export {
  Alert,
  Avatar,
  Breadcrumb,
  Descriptions,
  Divider,
  Empty,
  Pagination,
  Result,
  SelectionBar,
  Skeleton,
  Table,
  Tag,
  pageList,
  valueAt,
  type AlertProps,
  type BreadcrumbItem,
  type DescriptionItem,
  type EmptyProps,
  type PaginationProps,
  type ResultStatus,
  type SelectionBarProps,
  type TableColumn,
  type TablePagination,
  type TableProps,
  type TableSelection,
  type Tone,
} from './data'
export { AppRail, NavMenu, Tabs, tabIdOf, type AppRailItem, type AppRailProps, type NavGroup, type NavItem, type NavMenuProps, type TabChangeHow, type TabItem, type TabsProps } from './navigation'
export {
  checkRules,
  DateTimeInput,
  Form,
  FormItem,
  FormValidationError,
  NumberInput,
  Popconfirm,
  useForm,
  useWatch,
  type DateTimeInputProps,
  type FormInstance,
  type FormItemProps,
  type FormLayout,
  type FormProps,
  type FormRule,
  type NumberInputProps,
  type PopconfirmProps,
} from './formModel'
export { BarChart, LineChart, PieChart, niceTicks, type BarChartProps, type ChartHeight, type LineChartProps, type PieChartProps } from './charts'
export { Combobox, MultiSelect, type ComboboxOption, type ComboboxProps, type MultiSelectProps } from './Combobox'
export { ComboInput, type ComboInputOption, type ComboInputProps, type ComboInputSearch } from './ComboInput'
export { Gallery, type GalleryCellDrop, type GalleryCellRole, type GalleryDragEnd, type GalleryDragMove, type GalleryDropTarget, type GalleryHandle, type GalleryItem, type GalleryPointerDrag, type GalleryPointerDragOptions, type GalleryProps } from './Gallery'
export { MenuSelect, type MenuSelectChoice, type MenuSelectOption, type MenuSelectProps, type MenuSelectSeparator } from './MenuSelect'
export { AnchoredPanel, anchorRectOf, LayerPortal, placeLayer, PortalLayers, useAnchoredPlacement, useLayer, usePortalDefault, type AnchoredPanelProps, type AnchorRect, type LayerAlign, type LayerAnchor, type LayerEscape, type LayerHandle, type LayerOptions, type LayerPlacement, type LayerSide } from './layers'
export { ColorMenu, type ColorMenuLabels, type ColorMenuPart, type ColorMenuProps } from './ColorMenu'
export { PreviewDialog, type PreviewDialogPreview, type PreviewDialogProps, type PreviewStatus } from './PreviewDialog'
export { ExportDialog, formatBytes, type ExportDialogLabels, type ExportDialogProps, type ExportField, type ExportFormat, type ExportPreview, type ExportScope, type ExportState, type ExportValue } from './ExportDialog'
export { FindBar, type FindBarHandle, type FindBarLabels, type FindBarProps, type FindOptions } from './FindBar'
export { PropertiesDialog, type PropertiesDialogLabels, type PropertiesDialogProps, type PropertiesFact, type PropertiesField } from './PropertiesDialog'
export { CommentDrafts, type CommentDraftsProps } from './commentDrafts'
export { CommentComposer, CommentMarker, CommentsPanel, CommentThread, formatCommentTime, type CommentAnchor, type CommentComposerProps, type CommentData, type CommentFilter, type CommentLabels, type CommentMention, type CommentSort, type CommentMarkerProps, type CommentPerson, type CommentRect, type CommentsPanelProps, type CommentThreadData, type CommentThreadProps, type CommentWrite, type NewThread } from './Comments'
/** The workspace frame tree's functions (`workspaceTree.closePanel`, `workspaceTree.validateTree`, …). */
export * as workspaceTree from './workspaceTree'
export type { WorkspaceNode, WorkspaceSize, WorkspaceSplit, WorkspaceTabs } from './workspaceTree'
export { WorkspaceLayout, type WorkspaceLayoutProps, type WorkspacePanel } from './WorkspaceLayout'
export { DockArea, dockHeights, type DockAreaHandle, type DockAreaProps, type DockGroup, type DockSizing, type DockTab } from './DockArea'
export { FloatingPanels, automaticFloatingPosition, clampFloatingRect, resizeFloatingRect, type FloatingEdge, type FloatingPanel, type FloatingPanelsProps, type FloatingRect, type FloatingSize } from './FloatingPanels'
export { EyeButton, PanelFooter, RenameField, Thumbnail, deviceScale, renameWidth, type EyeSweep, type RenameFieldProps, type ThumbnailImage } from './PanelParts'
export { useWorkspaces, workspaceSlug, WORKSPACE_ACTIONS, type SavedWorkspace, type WorkspacePrefs, type Workspaces, type WorkspacesOptions } from './useWorkspaces'
export { kitStoreKey, readKitStore, removeKitStore, storedBytes, useKitStore, writeKitStore, type KitStoreOptions, type KitStoreWrite } from './kitStore'
export { Histogram, rankScale, smoothHistogram, type HistogramProps } from './Histogram'
export { TimecodeField, formatTimecode, parseTimecode, type TimecodeFieldProps } from './TimecodeField'
export { TransportBar, type TransportButton } from './TransportBar'
export { LevelMeter, meterFraction, meterLayout, type LevelMeterChannel, type LevelMeterHandle, type LevelMeterProps, type MeterBox, type MeterLayout } from './LevelMeter'
export { KeyframeLane, type Keyframe, type KeyframeLaneProps } from './KeyframeLane'
export { ColorPicker, hsvToRgb, parseHex, rgbToHex, rgbToHsv, type ColorPickerProps, type RGB } from './ColorPicker'
export { CurveEditor, RGB_IDENTITY, addCurvePoint, hitCurvePoint, moveCurvePoint, removeCurvePoint, sampleCurve, sortCurve, type CurveEditorProps, type CurveKind, type CurvePoint } from './CurveEditor'
export { ColorWheel, lightnessAt, wheelRadius, wheelValueAt, type ColorWheelProps } from './ColorWheel'
export { GradientSlider, SLIDER_GRADIENTS, sliderFraction, sliderValueAt, type GradientSliderProps } from './GradientSlider'
export { clamp, composing, useDragGesture, type DragPhase } from './colorGesture'
export { brandTokens, contrast, luminance, textOn, validBrand, type KitBrand } from './brand'
