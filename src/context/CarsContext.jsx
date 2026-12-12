import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  fetchAllCars,
  fetchCarById,
} from '../api/carsApi'
import { isApiEnabled } from '../api/config'
import { cars as staticCars } from '../data/cars'

/** @typedef {import('../data/carTypes.js').Car} Car */

/**
 * @type {React.Context<{
 *   cars: Car[],
 *   loading: boolean,
 *   error: string | null,
 *   source: string,
 *   getCarById: (id: string) => Car | undefined,
 *   refreshCar: (id: string) => Promise<Car | null>,
 *   reloadCatalog: () => Promise<void>
 * } | null>}
 */
const CarsContext = createContext(null)

export function CarsProvider({
  children,
}) {
  const [cars, setCars] = useState(
    staticCars,
  )

  const [loading, setLoading] = useState(
    isApiEnabled(),
  )

  const [error, setError] = useState(
    /** @type {string | null} */ (null),
  )

  const [source, setSource] = useState(
    isApiEnabled()
      ? 'api'
      : 'static',
  )

  const reloadCatalog =
    useCallback(
      async () => {
        if (!isApiEnabled()) {
          setCars(staticCars)
          setSource('static')
          setError(null)
          setLoading(false)
          return
        }

        setLoading(true)
        setError(null)

        try {
          const catalog =
            await fetchAllCars()

          setCars(catalog)
          setSource('api')
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load catalog',
          )

          setCars(staticCars)
          setSource(
            'static-fallback',
          )
        } finally {
          setLoading(false)
        }
      },
      [],
    )

  useEffect(() => {
    reloadCatalog()
  }, [reloadCatalog])

  const getCarById =
    useCallback(
      (id) =>
        cars.find(
          (car) => car.id === id,
        ),
      [cars],
    )

  const refreshCar =
    useCallback(
      async (id) => {
        if (!isApiEnabled()) {
          return null
        }

        try {
          const updated =
            await fetchCarById(id)

          if (updated) {
            setCars(
              (current) => {
                const exists =
                  current.some(
                    (car) =>
                      car.id === id,
                  )

                if (!exists) {
                  return [
                    ...current,
                    updated,
                  ]
                }

                return current.map(
                  (car) =>
                    car.id === id
                      ? updated
                      : car,
                )
              },
            )
          }

          return updated
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load vehicle',
          )

          return null
        }
      },
      [],
    )

  const value = useMemo(
    () => ({
      cars,
      loading,
      error,
      source,
      getCarById,
      refreshCar,
      reloadCatalog,
    }),
    [
      cars,
      loading,
      error,
      source,
      getCarById,
      refreshCar,
      reloadCatalog,
    ],
  )

  return (
    <CarsContext.Provider
      value={value}
    >
      {children}
    </CarsContext.Provider>
  )
}

export function useCarsCatalog() {
  const context =
    useContext(CarsContext)

  if (!context) {
    throw new Error(
      'useCarsCatalog must be used within CarsProvider',
    )
  }

  return context
}

export function useCar(carId) {
  const {
    loading,
    error,
    getCarById,
    refreshCar,
  } = useCarsCatalog()

  const car = carId
    ? getCarById(carId)
    : undefined

  useEffect(() => {
    if (
      !carId ||
      car ||
      loading
    ) {
      return
    }

    refreshCar(carId)
  }, [
    carId,
    car,
    loading,
    refreshCar,
  ])

  return {
    car,
    loading,
    error,
  }
}