import {
  Link,
  useLocation,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import {
  lazy,
  Suspense,
  useRef,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useCar, useCarsCatalog } from '../context/CarsContext.jsx'
import { useConfigStore } from '../store/configStore'
import {
  buildShareUrl,
  decodeBuildPayload,
} from '../utils/buildShare'
import {
  normalizeConfiguredBuild,
  normalizeSharedBuild,
} from '../utils/configuredBuild'
import {
  fetchSavedBuild,
  saveBuild,
} from '../api/carsApi'
import { isApiEnabled } from '../api/config'
import { getEffectiveSpecs } from '../utils/effectiveSpecs'
import ReviewForm from '../components/ReviewForm'
import { rememberBuild } from '../utils/garage'
import { getSelectionConflicts } from '../utils/optionCompatibility'
const CarViewer = lazy(() => import('../components/CarViewer'))
import OptionPanel from '../components/OptionPanel'
import PriceSidebar from '../components/PriceSidebar'
import SpecSheet from '../components/SpecSheet'
import ReviewList from '../components/ReviewList'
import EngineSoundButton from '../components/EngineSoundButton'

export default function Configurator() {
  const { id } = useParams()
  const [searchParams] =
    useSearchParams()
  const location = useLocation()

  const initForCar = useConfigStore(
    (s) => s.initForCar,
  )
  const clearCar = useConfigStore(
    (s) => s.clearCar,
  )
  const selectedOptions =
    useConfigStore(
      (s) => s.selectedOptions,
    )
  const selectOption =
    useConfigStore(
      (s) => s.selectOption,
    )
  const accentColor =
    useConfigStore(
      (s) => s.accentColor,
    )

  const { car } = useCar(id)
  const { refreshCar } = useCarsCatalog()
  const initialized = useRef(null)

  const buildParam =
    searchParams.get('build')

  const savedBuildId =
    searchParams.get('saved')

  const routedBuild = useMemo(
    () =>
      normalizeConfiguredBuild(
        location.state?.configuredBuild,
      ),
    [location.state],
  )

  const [
    persistedBuild,
    setPersistedBuild,
  ] = useState(
    /** @type {import('../utils/configuredBuild.js').ConfiguredBuild | null} */
    (null),
  )

  const [
    savedBuildError,
    setSavedBuildError,
  ] = useState(
    /** @type {string | null} */
    (null),
  )

  const [
    loadingSavedBuild,
    setLoadingSavedBuild,
  ] = useState(false)

  const [
    savingBuild,
    setSavingBuild,
  ] = useState(false)

  const [
    savedBuildRecordId,
    setSavedBuildRecordId,
  ] = useState(null)

  const [
    buildActionMessage,
    setBuildActionMessage,
  ] = useState(null)

  const sharedBuild = useMemo(() => {
    if (!buildParam) {
      return null
    }

    const sharedOptions =
      decodeBuildPayload(
        buildParam,
      )

    return sharedOptions
      ? normalizeSharedBuild(
          id,
          sharedOptions,
        )
      : null
  }, [
    id,
    buildParam,
  ])

  useEffect(() => {
    let cancelled = false

    if (
      !savedBuildId ||
      buildParam
    ) {
      setPersistedBuild(null)
      setSavedBuildError(null)
      setLoadingSavedBuild(false)

      return undefined
    }

    if (
      routedBuild?.buildId ===
      savedBuildId
    ) {
      if (
        routedBuild.carId !== id
      ) {
        setPersistedBuild(null)
        setSavedBuildError(
          'Saved build does not match this vehicle.',
        )
      } else {
        setPersistedBuild(
          routedBuild,
        )
        setSavedBuildError(null)
      }

      setLoadingSavedBuild(false)

      return undefined
    }

    setPersistedBuild(null)
    setSavedBuildError(null)
    setLoadingSavedBuild(true)

    fetchSavedBuild(
      savedBuildId,
    )
      .then((response) => {
        const build =
          normalizeConfiguredBuild(
            response,
          )

        if (
          !build?.buildId ||
          build.buildId !==
            savedBuildId
        ) {
          throw new Error(
            'Saved build is invalid.',
          )
        }

        if (
          build.carId !== id
        ) {
          throw new Error(
            'Saved build does not match this vehicle.',
          )
        }

        if (!cancelled) {
          setPersistedBuild(
            build,
          )
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSavedBuildError(
            err instanceof Error
              ? err.message
              : 'Build not found.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingSavedBuild(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [
    id,
    buildParam,
    routedBuild,
    savedBuildId,
  ])

  useEffect(() => {
    if (!car) {
      clearCar()
      return undefined
    }

    if (
      loadingSavedBuild ||
      savedBuildError
    ) {
      clearCar()
      return undefined
    }

    const build =
      sharedBuild ??
      persistedBuild

    const identity = JSON.stringify([id, buildParam, savedBuildId, build])
    const current = useConfigStore.getState()
    const options = initialized.current === identity && current.selectedCarId === id
      ? current.selectedOptions : build?.selectedOptions
    let draft = null
    if (!build && !buildParam && !savedBuildId) {
      try { draft = JSON.parse(sessionStorage.getItem('configurauto.draft.' + id)) } catch {}
    }
    initForCar(car, options ?? draft)
    initialized.current = identity
  }, [
    car,
    clearCar,
    initForCar,
    loadingSavedBuild,
    persistedBuild,
    savedBuildError,
    sharedBuild,
  ])

  useEffect(() => {
    if (!car) {
      return undefined
    }

    const root =
      document.documentElement

    const previousAccent =
      root.style.getPropertyValue(
        '--color-accent',
      )

    root.style.setProperty(
      '--color-accent',
      accentColor,
    )

    return () => {
      if (previousAccent) {
        root.style.setProperty(
          '--color-accent',
          previousAccent,
        )
      } else {
        root.style.removeProperty(
          '--color-accent',
        )
      }
    }
  }, [
    car,
    accentColor,
  ])

  const effectiveSpecs =
    useMemo(() => {
      if (!car) {
        return null
      }

      return getEffectiveSpecs(
        car,
        selectedOptions,
      )
    }, [
      car,
      selectedOptions,
    ])

  /*
   * Keep the currently loaded persisted-build id visible to
   * the save controls. A subsequent save intentionally creates
   * a new saved-build record rather than mutating the original
   * record, preserving the user's previous configuration.
   */
  useEffect(() => {
    setSavedBuildRecordId(
      persistedBuild?.buildId ??
        null,
    )

    setBuildActionMessage(null)
  }, [
    persistedBuild?.buildId,
    id,
  ])

  const handleSaveBuild =
    async () => {
      if (
        !car ||
        savingBuild
      ) {
        return
      }

      setSavingBuild(true)
      setBuildActionMessage(null)

      try {
        rememberBuild(car.id, selectedOptions)
        setBuildActionMessage('Saved on this device.')
        if (isApiEnabled()) {
          try {
            const response = await saveBuild(car.id, selectedOptions)
            rememberBuild(car.id, selectedOptions, response.id)
            setSavedBuildRecordId(response.id)
            setBuildActionMessage('Saved on this device and to the server.')
          } catch {
            setBuildActionMessage('Saved on this device. The server copy could not be saved.')
          }
        }
      } catch (err) {
        setBuildActionMessage(
          err instanceof Error
            ? err.message
            : 'Unable to save build.',
        )
      } finally {
        setSavingBuild(false)
      }
    }

  const handleShareBuild =
    async () => {
      if (!car) {
        return
      }

      /*
       * URL sharing uses the complete current configuration,
       * not merely the base vehicle.
       */
      const shareUrl =
        buildShareUrl(
          car.id,
          selectedOptions,
        )

      try {
        /*
         * Prefer the native share sheet when the browser
         * supports it.
         */
        if (
          typeof navigator !==
            'undefined' &&
          typeof navigator.share ===
            'function'
        ) {
          await navigator.share({
            title: `${car.year} ${car.make} ${car.model}`,
            text: 'View this ConfigurAuto build.',
            url: shareUrl,
          })

          setBuildActionMessage(
            'Build shared.',
          )

          return
        }

        /*
         * Desktop browsers normally use the clipboard
         * fallback.
         */
        if (
          typeof navigator !==
            'undefined' &&
          navigator.clipboard
            ?.writeText
        ) {
          await navigator.clipboard.writeText(
            shareUrl,
          )

          setBuildActionMessage(
            'Build link copied to clipboard.',
          )

          return
        }

        /*
         * Last-resort fallback for environments without
         * either Web Share or Clipboard API support.
         */
        setBuildActionMessage(
          shareUrl,
        )
      } catch (err) {
        /*
         * Closing/cancelling the native share dialog is
         * not an application failure.
         */
        if (
          typeof DOMException !==
            'undefined' &&
          err instanceof DOMException &&
          err.name ===
            'AbortError'
        ) {
          return
        }

        setBuildActionMessage(
          err instanceof Error
            ? err.message
            : 'Unable to share build.',
        )
      }
    }

  if (loadingSavedBuild) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div
          className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-steel border-t-[var(--color-accent)]"
          role="status"
          aria-label="Loading saved build"
        />

        <p className="mt-4 text-sm text-steel">
          Loading saved build…
        </p>
      </div>
    )
  }

  const invalid = (buildParam && !sharedBuild) || (car && getSelectionConflicts(car, (sharedBuild ?? persistedBuild)?.selectedOptions).length > 0)
  if (savedBuildError || invalid) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-bold text-offwhite">
          Build unavailable
        </h1>

        <p className="mt-3 text-sm text-steel">
          {savedBuildError || 'This link contains an invalid or unavailable option.'}
        </p>

        <Link
          to="/"
          className="accent-ring mt-8 inline-block rounded border border-steel/40 px-5 py-2.5 text-sm"
        >
          Back to Garage
        </Link>
      </div>
    )
  }

  if (
    !car ||
    !effectiveSpecs
  ) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-steel">
          Configurator
        </p>

        <h1 className="mt-2 text-2xl font-bold text-offwhite">
          Vehicle not found
        </h1>

        <p className="mt-3 text-sm text-steel">
          No car matches id{' '}
          <span className="font-tabular text-offwhite/80">
            {id}
          </span>{' '}
          in the catalog.
        </p>

        <Link
          to="/"
          className="accent-ring mt-8 inline-block rounded border border-steel/40 px-5 py-2.5 text-sm font-medium transition-colors hover:border-[var(--color-accent)]"
        >
          Back to Garage
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-28 lg:pb-8">
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Link
          to="/"
          className="text-sm text-steel transition-colors hover:accent-text"
        >
          ← Garage
        </Link>

        <div>
          <h1 className="text-2xl font-bold">
            {car.make} {car.model}
          </h1>

          <p className="text-sm text-steel">
            {car.year} · {car.bodyStyle}
          </p>
        </div>

        <Link className="accent-ring rounded border px-2 py-1" to={'/drive?'+new URLSearchParams({car:car.id,...Object.fromEntries(Object.entries(selectedOptions).filter(([,v])=>v!=null))})}>Drive this build</Link>
        <Link className="accent-ring rounded border px-2 py-1" to="/studio" state={{carId:car.id, selectedOptions}}>Review this build</Link>
        <EngineSoundButton key={car.id}
          category={
            car.engineSoundCategory
          }
        />

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={
              handleShareBuild
            }
            className="accent-ring rounded border border-steel/40 px-3 py-2 text-xs font-medium transition-colors hover:border-[var(--color-accent)] hover:accent-text"
          >
            Share Build
          </button>

          <button
            type="button"
            onClick={
              handleSaveBuild
            }
            disabled={savingBuild}
            className="accent-ring rounded bg-[var(--color-accent)] px-3 py-2 text-xs font-semibold text-graphite transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
          >
            {savingBuild
              ? 'Saving…'
              : savedBuildRecordId
                ? 'Save New Version'
                : 'Save Build'}
          </button>
        </div>
      </div>

      {buildActionMessage && (
        <div
          className="mb-6 rounded border border-steel/20 bg-surface px-4 py-3 text-xs text-steel"
          role="status"
        >
          {buildActionMessage}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          <Suspense fallback={<p role="status">Opening 3D preview…</p>}><CarViewer car={car} /></Suspense>

          <OptionPanel
            car={car}
            selectedOptions={
              selectedOptions
            }
            selectOption={(category, optionId) => {
                selectOption(category, optionId)
                const current = useConfigStore.getState().selectedOptions
                if (buildParam || savedBuildId) {
                  const url = new URL(buildShareUrl(id,current))
                  window.history.replaceState(window.history.state,'',url.pathname + url.search)
                }
                try {sessionStorage.setItem('configurauto.draft.'+id,JSON.stringify(current))} catch {}
              }}
          />

          <SpecSheet
            car={car}
            effectiveSpecs={
              effectiveSpecs
            }
          />

          <section>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-steel">
              Reviews
            </h2>

            <ReviewList
              reviews={car.reviews} carId={car.id}
            />
            <ReviewForm key={car.id} carId={car.id} onSubmitted={() => refreshCar(car.id)} />
          </section>
        </div>

        <PriceSidebar
          car={car}
          selectedOptions={
            selectedOptions
          }
        />
      </div>
    </div>
  )
}
