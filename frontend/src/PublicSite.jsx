import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import './styles/site.css';
import { AuthProvider } from './context/AuthContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { ActiveChildProvider } from './context/ActiveChildContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AddToHomeScreen from './components/AddToHomeScreen.jsx';
import SessionPacingReminder from './components/SessionPacingReminder.jsx';

import Home from './pages/Home.jsx';
import HowItWorks from './pages/HowItWorks.jsx';
import Pricing from './pages/Pricing.jsx';
import CheckoutStatus from './pages/CheckoutStatus.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import ThankYou from './pages/ThankYou.jsx';
import AddChild from './pages/AddChild.jsx';
import LessonHub from './pages/LessonHub.jsx';
import ArabicCurriculumHub from './pages/ArabicCurriculumHub.jsx';
import ComingSoonPillar from './pages/ComingSoonPillar.jsx';
import StageLessons from './pages/StageLessons.jsx';
import LetterLoop from './pages/LetterLoop.jsx';
import LetterStageTest from './pages/LetterStageTest.jsx';
import LetterStagePrint from './pages/LetterStagePrint.jsx';
import PracticalStage from './pages/PracticalStage.jsx';
import Lesson from './pages/Lesson.jsx';
import StageCheckpoint from './pages/StageCheckpoint.jsx';
import StageRecap from './pages/StageRecap.jsx';
import StageVideo from './pages/StageVideo.jsx';
import StageReviewHub from './pages/StageReviewHub.jsx';
import LevelPrintable from './pages/LevelPrintable.jsx';
import Progress from './pages/Progress.jsx';
import Account from './pages/Account.jsx';
import Privacy from './pages/Privacy.jsx';
import Terms from './pages/Terms.jsx';
import NotFound from './pages/NotFound.jsx';
import KidHome from './pages/kid/KidHome.jsx';
import KidLetters from './pages/kid/KidLetters.jsx';
import KidLetter from './pages/kid/KidLetter.jsx';
import KidStageTest from './pages/kid/KidStageTest.jsx';
import KidTogether from './pages/kid/KidTogether.jsx';
import KidStickers from './pages/kid/KidStickers.jsx';
import KidIslam from './pages/kid/KidIslam.jsx';
import KidIslamStage from './pages/kid/KidIslamStage.jsx';
import KidQuran from './pages/kid/KidQuran.jsx';
import KidQuranUnit from './pages/kid/KidQuranUnit.jsx';
import PlayReport from './components/PlayReport.jsx';

// Kid screens (Design B) are full-screen: no site navbar or footer.
/** Old page moved: fills :params from the current URL into `to` and redirects. */
function MovedTo({ to }) {
  const params = useParams();
  return <Navigate to={to.replace(/:(\w+)/g, (_, k) => params[k] ?? '')} replace />;
}

function useKidScreen() {
  return useLocation().pathname.startsWith('/play');
}
function SiteChrome({ children }) {
  return useKidScreen() ? null : children;
}
// The Arabic course (older kids & adults) gets the calm look; every other
// non-kid page gets the new parent look. See styles/site.css.
function useSiteLook() {
  const path = useLocation().pathname;
  return /^\/lessons\/(curriculum|stage|level)(\/|$)/.test(path) ? 'site-calm' : 'site-new';
}
function SiteFrame({ children }) {
  return (
    <div className={useSiteLook()} style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {children}
    </div>
  );
}

export default function PublicSite() {
  return (
    <SiteFrame>
    <AuthProvider>
      <LanguageProvider>
      <ActiveChildProvider>
          <SiteChrome><Navbar /></SiteChrome>
          <main style={{ flex: 1 }}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/play" element={<KidHome />} />
              <Route path="/play/letters" element={<KidLetters />} />
              <Route path="/play/letters/:letterNo" element={<KidLetter />} />
              <Route path="/play/letters/stage/:stageNo/test" element={<KidStageTest />} />
              <Route path="/play/together" element={<KidTogether />} />
              <Route path="/play/stickers" element={<KidStickers />} />
              <Route path="/play/islam" element={<KidIslam />} />
              <Route path="/play/islam/:stageNo" element={<KidIslamStage />} />
              <Route path="/play/quran" element={<KidQuran />} />
              <Route path="/play/quran/:orderIndex" element={<KidQuranUnit />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/checkout" element={<CheckoutStatus />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route
                path="/thank-you"
                element={
                  <ProtectedRoute>
                    <ThankYou />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/add-child"
                element={
                  <ProtectedRoute>
                    <AddChild />
                  </ProtectedRoute>
                }
              />
              {/* These three are the Lessons Hub "index" views - deliberately public
                  (not wrapped in ProtectedRoute) so a visitor can browse the pillar
                  tiles and the stage grid before signing up. Everything one level
                  deeper (an actual stage's lesson list, a lesson, a checkpoint) stays
                  protected - guests see the shape of the curriculum, never real
                  content. */}
              <Route path="/lessons" element={<LessonHub />} />
              <Route path="/lessons/curriculum" element={<ArabicCurriculumHub />} />
              <Route path="/lessons/quran" element={<Navigate to="/play/quran" replace />} />
              <Route path="/lessons/quran/unit/:orderIndex" element={<MovedTo to="/play/quran/:orderIndex" />} />
              <Route path="/lessons/letters" element={<Navigate to="/play/letters" replace />} />
              <Route path="/lessons/letters/stage/:stageNo" element={<Navigate to="/play/letters" replace />} />
              <Route path="/lessons/letters/stage/:stageNo/test" element={<MovedTo to="/play/letters/stage/:stageNo/test" />} />
              <Route
                path="/lessons/letters/stage/:stageNo/print/:kind"
                element={
                  <ProtectedRoute>
                    <LetterStagePrint />
                  </ProtectedRoute>
                }
              />
              <Route path="/lessons/letters/:letterNo" element={<MovedTo to="/play/letters/:letterNo" />} />
              {/* Islamic topics and letters moved to the Design B play screens. */}
              <Route path="/lessons/practical" element={<Navigate to="/play/islam" replace />} />
              <Route path="/lessons/practical/stage/:stageNo" element={<MovedTo to="/play/islam/:stageNo" />} />
              {/* Dev-only (dead-code-eliminated from production builds): the
                  same pages without the login wall, fed by the local content
                  fixture, for previewing before the DB migration has run. */}
              {import.meta.env.DEV && <Route path="/dev/letters/:letterNo" element={<LetterLoop />} />}
              {import.meta.env.DEV && <Route path="/dev/stage/:stageNo/test" element={<LetterStageTest />} />}
              {import.meta.env.DEV && <Route path="/dev/stage/:stageNo/print/:kind" element={<LetterStagePrint />} />}
              {import.meta.env.DEV && <Route path="/dev/practical/stage/:stageNo" element={<PracticalStage />} />}
              {import.meta.env.DEV && <Route path="/dev/play-report" element={<div className="container" style={{ padding: '48px 0' }}><PlayReport childId={null} /></div>} />}
              <Route path="/lessons/coming-soon/:pillarKey" element={<ComingSoonPillar />} />
              <Route
                path="/lessons/stage/:stageId"
                element={
                  <ProtectedRoute>
                    <StageLessons />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lessons/stage/:stageId/lesson/:orderIndex"
                element={
                  <ProtectedRoute>
                    <Lesson />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lessons/stage/:stageId/checkpoint/:checkpointOrder"
                element={
                  <ProtectedRoute>
                    <StageCheckpoint />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lessons/stage/:stageId/video"
                element={
                  <ProtectedRoute>
                    <StageVideo />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lessons/stage/:stageId/recap/:checkpointOrder"
                element={
                  <ProtectedRoute>
                    <StageRecap />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lessons/stage/:stageId/review"
                element={
                  <ProtectedRoute>
                    <StageReviewHub />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lessons/level/:levelId/printable"
                element={
                  <ProtectedRoute>
                    <LevelPrintable />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/progress"
                element={
                  <ProtectedRoute>
                    <Progress />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account"
                element={
                  <ProtectedRoute>
                    <Account />
                  </ProtectedRoute>
                }
              />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <SiteChrome><Footer /></SiteChrome>
          <AddToHomeScreen />
          <SessionPacingReminder />
      </ActiveChildProvider>
      </LanguageProvider>
    </AuthProvider>
    </SiteFrame>
  );
}
