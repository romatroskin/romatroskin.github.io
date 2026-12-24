import { AppFallback, ErrorBoundary } from '@/components/common/ErrorBoundary'
import { OrganizationSchema } from '@/components/common/StructuredData/StructuredData'
import Header from '@/components/ui/Header/Header'
import { SkipLink } from '@/components/ui/SkipLink/SkipLink'
import { Backdrop } from '@/experience/Backdrop'
import { ExperienceProvider } from '@/experience/ExperienceProvider'
import { useFilm } from '@/film/FilmContext'
import { FilmProvider } from '@/film/FilmProvider'
import { OrderProvider } from '@/order/OrderProvider'
import { CityStop } from '@/stops/CityStop'
import { ContactStop } from '@/stops/ContactStop'
import { ControlRoomStop } from '@/stops/ControlRoomStop'
import { EngineStop } from '@/stops/EngineStop'
import { PhoneStop } from '@/stops/PhoneStop'
import { StorefrontStop } from '@/stops/StorefrontStop'
import { WatchStop } from '@/stops/WatchStop'
import { TEXT, TextContext, type Language } from '@/text/TextContext'

function Page() {
  const { activeStop, goToStop } = useFilm()
  return (
    <>
      <SkipLink href="#main" />
      <Header onNavigate={goToStop} activeStop={activeStop} />
      <Backdrop />
      <main id="main">
        <CityStop />
        <StorefrontStop />
        <EngineStop />
        <ControlRoomStop />
        <PhoneStop />
        <WatchStop />
        <ContactStop />
      </main>
    </>
  )
}

export default function App({ language = 'en' }: { language?: Language }) {
  return (
    <TextContext.Provider value={TEXT[language]}>
      <ErrorBoundary FallbackComponent={AppFallback}>
        <OrganizationSchema />
        <ExperienceProvider>
          <OrderProvider>
            <FilmProvider>
              <Page />
            </FilmProvider>
          </OrderProvider>
        </ExperienceProvider>
      </ErrorBoundary>
    </TextContext.Provider>
  )
}
