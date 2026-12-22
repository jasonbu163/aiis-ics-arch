/**
 * 文件路径: /frontend-typescript/src/main.ts
 * 功能描述: Vue 应用入口文件，初始化应用和全局插件
 * 主要功能:
 *   - 创建 Vue 应用实例
 *   - 注册 Ant Design Vue 组件和图标
 *   - 配置 Pinia 状态管理
 *   - 配置 Vue Router 路由
 *   - 初始化主题系统
 */
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { App as AntApp, Alert, AutoComplete, Avatar, Breadcrumb, Button, Calendar as AntCalendar, Card, Checkbox, Col, ConfigProvider, DatePicker, Descriptions, Dropdown, Empty, Form, Input, InputNumber, Menu, Modal, Pagination, Popconfirm, Popover, Progress, Radio, Row, Select, Slider, Spin, Switch as AntSwitch, Table, Tabs, Tag, TimePicker, Tooltip } from 'ant-design-vue'
import {
  AimOutlined as Aim,
  ArrowLeftOutlined as ArrowLeft,
  ArrowUpOutlined as ArrowUp,
  InboxOutlined as Box,
  CarryOutOutlined as Briefcase,
  CalendarOutlined as Calendar,
  CheckOutlined as Check,
  CheckSquareOutlined as Checked,
  CheckCircleOutlined as CircleCheck,
  ClockCircleOutlined as Clock,
  CloseOutlined as Close,
  DollarOutlined as Coin,
  AppstoreOutlined as Collection,
  ShareAltOutlined as Connection,
  FundOutlined as Cpu,
  AreaChartOutlined as DataAnalysis,
  BarChartOutlined as DataBoard,
  LineChartOutlined as DataLine,
  DeleteOutlined as Delete,
  FileTextOutlined as Document,
  DownloadOutlined as Download,
  EditOutlined as Edit,
  FormOutlined as EditPen,
  MenuUnfoldOutlined as Expand,
  FileOutlined as Files,
  CheckSquareOutlined as Finished,
  FlagOutlined as Flag,
  MenuFoldOutlined as Fold,
  FolderOutlined as Folder,
  FullscreenOutlined as FullScreen,
  AppstoreOutlined as Grid,
  HomeOutlined as House,
  ThunderboltOutlined as Lightning,
  UnorderedListOutlined as List,
  LoadingOutlined as Loading,
  LockOutlined as Lock,
  DesktopOutlined as Monitor,
  BulbOutlined as Moon,
  BookOutlined as Notebook,
  DashboardOutlined as Odometer,
  BankOutlined as OfficeBuilding,
  ControlOutlined as Operation,
  DesktopOutlined as Platform,
  PlusOutlined as Plus,
  TagOutlined as PriceTag,
  PrinterOutlined as Printer,
  SendOutlined as Promotion,
  ReloadOutlined as Refresh,
  RedoOutlined as RefreshRight,
  FileSearchOutlined as ScaleToOriginal,
  ScissorOutlined as Scissor,
  SearchOutlined as Search,
  ControlOutlined as SetUp,
  SettingOutlined as Setting,
  SafetyCertificateOutlined as Stamp,
  StarOutlined as Star,
  BulbOutlined as Sunny,
  BulbOutlined as Sunrise,
  SwapOutlined as Switch,
  PoweroffOutlined as SwitchButton,
  ProfileOutlined as Tickets,
  FieldTimeOutlined as Timer,
  ToolOutlined as Tools,
  LineChartOutlined as TrendCharts,
  TrophyOutlined as Trophy,
  UploadOutlined as Upload,
  UserOutlined as User,
  UserOutlined as UserFilled,
  VideoCameraOutlined as VideoCamera,
  PauseCircleOutlined as VideoPause,
  PlayCircleOutlined as VideoPlay,
  EyeOutlined as View,
  WarningOutlined as Warning,
  ThunderboltOutlined as WindPower,
} from '@ant-design/icons-vue'
import router from './router'
import App from './App.vue'
import './styles/theme.css'
import i18n from './locales'
import { useThemeStore } from './store/theme'

const app = createApp(App)

export const pwIcons = {
  Aim,
  ArrowLeft,
  ArrowUp,
  Box,
  Briefcase,
  Calendar,
  Check,
  Checked,
  CircleCheck,
  Clock,
  Close,
  Coin,
  Collection,
  Connection,
  Cpu,
  DataAnalysis,
  DataBoard,
  DataLine,
  Delete,
  Document,
  Download,
  Edit,
  EditPen,
  Expand,
  Files,
  Finished,
  Flag,
  Fold,
  Folder,
  FullScreen,
  Grid,
  House,
  Lightning,
  List,
  Loading,
  Lock,
  Monitor,
  Moon,
  Notebook,
  Odometer,
  OfficeBuilding,
  Operation,
  Platform,
  Plus,
  PriceTag,
  Printer,
  Promotion,
  Refresh,
  RefreshRight,
  ScaleToOriginal,
  Scissor,
  Search,
  SetUp,
  Setting,
  Stamp,
  Star,
  Sunny,
  Sunrise,
  Switch,
  SwitchButton,
  Tickets,
  Timer,
  Tools,
  TrendCharts,
  Trophy,
  Upload,
  User,
  UserFilled,
  VideoCamera,
  VideoPause,
  VideoPlay,
  View,
  Warning,
  WindPower,
}

for (const [key, component] of Object.entries(pwIcons)) {
  app.component(key, component)
}

app.use(createPinia())
app.use(router)
for (const component of [
  AntApp, Alert, AutoComplete, Avatar, Breadcrumb, Button, AntCalendar, Card, Checkbox,
  Col, ConfigProvider, DatePicker, Descriptions, Dropdown, Empty, Form, Input, InputNumber,
  Menu, Modal, Pagination, Popconfirm, Popover, Progress, Radio, Row, Select, Slider, Spin,
  AntSwitch, Table, Tabs, Tag, TimePicker, Tooltip
]) app.use(component)
app.use(i18n)

// 初始化主题
const themeStore = useThemeStore()
themeStore.initTheme()
themeStore.listenToSystemTheme()

app.mount('#app')
