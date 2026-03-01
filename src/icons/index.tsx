import React from "react";

import PlusIconSvg from "./plus.svg";
import CloseIconSvg from "./close.svg";
import BoxIconSvg from "./box.svg";
import CheckCircleIconSvg from "./check-circle.svg";
import AlertIconSvg from "./alert.svg";
import InfoIconSvg from "./info.svg";
import ErrorIconSvg from "./info-hexa.svg";
import BoltIconSvg from "./bolt.svg";
import ArrowUpIconSvg from "./arrow-up.svg";
import ArrowDownIconSvg from "./arrow-down.svg";
import FolderIconSvg from "./folder.svg";
import VideoIconSvg from "./videos.svg";
import AudioIconSvg from "./audio.svg";
import GridIconSvg from "./grid.svg";
import FileIconSvg from "./file.svg";
import DownloadIconSvg from "./download.svg";
import ArrowRightIconSvg from "./arrow-right.svg";
import GroupIconSvg from "./group.svg";
import BoxIconLineSvg from "./box-line.svg";
import ShootingStarIconSvg from "./shooting-star.svg";
import CedisLineIconSvg from "./cedis-line.svg";
import TrashBinIconSvg from "./trash.svg";
import AngleUpIconSvg from "./angle-up.svg";
import AngleDownIconSvg from "./angle-down.svg";
import PencilIconSvg from "./pencil.svg";
import CheckLineIconSvg from "./check-line.svg";
import CloseLineIconSvg from "./close-line.svg";
import ChevronDownIconSvg from "./chevron-down.svg";
import ChevronUpIconSvg from "./chevron-up.svg";
import PaperPlaneIconSvg from "./paper-plane.svg";
import LockIconSvg from "./lock.svg";
import EnvelopeIconSvg from "./envelope.svg";
import UserIconSvg from "./user-line.svg";
import CalenderIconSvg from "./calender-line.svg";
import EyeIconSvg from "./eye.svg";
import EyeCloseIconSvg from "./eye-close.svg";
import TimeIconSvg from "./time.svg";
import CopyIconSvg from "./copy.svg";
import ChevronLeftIconSvg from "./chevron-left.svg";
import UserCircleIconSvg from "./user-circle.svg";
import TaskIconSvg from "./task-icon.svg";
import ListIconSvg from "./list.svg";
import TableIconSvg from "./table.svg";
import PageIconSvg from "./page.svg";
import PieChartIconSvg from "./pie-chart.svg";
import BoxCubeIconSvg from "./box-cube.svg";
import PlugInIconSvg from "./plug-in.svg";
import DocsIconSvg from "./docs.svg";
import MailIconSvg from "./mail-line.svg";
import HorizontaLDotsSvg from "./horizontal-dots.svg";
import ChatIconSvg from "./chat.svg";
import MoreDotIconSvg from "./more-dot.svg";
import BellIconSvg from "./bell.svg";

type SvgComponent = React.FC<{ className?: string; title?: string }>;

const wrapSvg = (Svg: SvgComponent | React.ComponentType<Record<string, unknown>>): SvgComponent => {
  const Wrapped: SvgComponent = (props) => {
    // Only render if Svg is a valid React component function
    if (typeof Svg === "function") {
      return <Svg {...props} />;
    }
    
    // If Svg is still an object (SVGR didn't process it), return null
    // This means the webpack config needs adjustment
    console.warn('SVG import is not a component:', Svg);
    return null;
  };
  return Wrapped;
};

const PlusIcon = wrapSvg(PlusIconSvg);
const CloseIcon = wrapSvg(CloseIconSvg);
const BoxIcon = wrapSvg(BoxIconSvg);
const CheckCircleIcon = wrapSvg(CheckCircleIconSvg);
const AlertIcon = wrapSvg(AlertIconSvg);
const InfoIcon = wrapSvg(InfoIconSvg);
const ErrorIcon = wrapSvg(ErrorIconSvg);
const BoltIcon = wrapSvg(BoltIconSvg);
const ArrowUpIcon = wrapSvg(ArrowUpIconSvg);
const ArrowDownIcon = wrapSvg(ArrowDownIconSvg);
const FolderIcon = wrapSvg(FolderIconSvg);
const VideoIcon = wrapSvg(VideoIconSvg);
const AudioIcon = wrapSvg(AudioIconSvg);
const GridIcon = wrapSvg(GridIconSvg);
const FileIcon = wrapSvg(FileIconSvg);
const DownloadIcon = wrapSvg(DownloadIconSvg);
const ArrowRightIcon = wrapSvg(ArrowRightIconSvg);
const GroupIcon = wrapSvg(GroupIconSvg);
const BoxIconLine = wrapSvg(BoxIconLineSvg);
const ShootingStarIcon = wrapSvg(ShootingStarIconSvg);
const CedisLineIcon = wrapSvg(CedisLineIconSvg);
const TrashBinIcon = wrapSvg(TrashBinIconSvg);
const AngleUpIcon = wrapSvg(AngleUpIconSvg);
const AngleDownIcon = wrapSvg(AngleDownIconSvg);
const PencilIcon = wrapSvg(PencilIconSvg);
const CheckLineIcon = wrapSvg(CheckLineIconSvg);
const CloseLineIcon = wrapSvg(CloseLineIconSvg);
const ChevronDownIcon = wrapSvg(ChevronDownIconSvg);
const ChevronUpIcon = wrapSvg(ChevronUpIconSvg);
const PaperPlaneIcon = wrapSvg(PaperPlaneIconSvg);
const LockIcon = wrapSvg(LockIconSvg);
const EnvelopeIcon = wrapSvg(EnvelopeIconSvg);
const UserIcon = wrapSvg(UserIconSvg);
const CalenderIcon = wrapSvg(CalenderIconSvg);
const EyeIcon = wrapSvg(EyeIconSvg);
const EyeCloseIcon = wrapSvg(EyeCloseIconSvg);
const TimeIcon = wrapSvg(TimeIconSvg);
const CopyIcon = wrapSvg(CopyIconSvg);
const ChevronLeftIcon = wrapSvg(ChevronLeftIconSvg);
const UserCircleIcon = wrapSvg(UserCircleIconSvg);
const TaskIcon = wrapSvg(TaskIconSvg);
const ListIcon = wrapSvg(ListIconSvg);
const TableIcon = wrapSvg(TableIconSvg);
const PageIcon = wrapSvg(PageIconSvg);
const PieChartIcon = wrapSvg(PieChartIconSvg);
const BoxCubeIcon = wrapSvg(BoxCubeIconSvg);
const PlugInIcon = wrapSvg(PlugInIconSvg);
const DocsIcon = wrapSvg(DocsIconSvg);
const MailIcon = wrapSvg(MailIconSvg);
const HorizontaLDots = wrapSvg(HorizontaLDotsSvg);
const ChatIcon = wrapSvg(ChatIconSvg);
const MoreDotIcon = wrapSvg(MoreDotIconSvg);
const BellIcon = wrapSvg(BellIconSvg);

export {
  DownloadIcon,
  BellIcon,
  MoreDotIcon,
  FileIcon,
  GridIcon,
  AudioIcon,
  VideoIcon,
  BoltIcon,
  PlusIcon,
  BoxIcon,
  CloseIcon,
  CheckCircleIcon,
  AlertIcon,
  InfoIcon,
  ErrorIcon,
  ArrowUpIcon,
  FolderIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  GroupIcon,
  BoxIconLine,
  ShootingStarIcon,
  CedisLineIcon,
  TrashBinIcon,
  AngleUpIcon,
  AngleDownIcon,
  PencilIcon,
  CheckLineIcon,
  CloseLineIcon,
  ChevronDownIcon,
  PaperPlaneIcon,
  EnvelopeIcon,
  LockIcon,
  UserIcon,
  CalenderIcon,
  EyeIcon,
  EyeCloseIcon,
  TimeIcon,
  CopyIcon,
  ChevronLeftIcon,
  UserCircleIcon,
  ListIcon,
  TableIcon,
  PageIcon,
  TaskIcon,
  PieChartIcon,
  BoxCubeIcon,
  PlugInIcon,
  DocsIcon,
  MailIcon,
  HorizontaLDots,
  ChevronUpIcon,
  ChatIcon,
};
