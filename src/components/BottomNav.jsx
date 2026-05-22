import { NavLink, useLocation } from 'react-router-dom'

import { useEffect, useState } from 'react'

import AddPhotoFlow from './AddPhotoFlow.jsx'

import TranslateBar from './TranslateBar.jsx'



const linkCls =

  'relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[10px] font-semibold text-ink-faint transition-all duration-150'



function IconHome({ active }) {

  return (

    <svg

      className={`h-[22px] w-[22px] transition-colors ${active ? 'text-coral' : 'text-ink-faint'}`}

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="2"

      aria-hidden

    >

      <path d="M4 10L12 3l8 7v10a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1V10z" />

    </svg>

  )

}



function IconStar({ active }) {

  return (

    <svg

      className={`h-[22px] w-[22px] transition-colors ${active ? 'text-coral' : 'text-ink-faint'}`}

      viewBox="0 0 24 24"

      fill={active ? 'currentColor' : 'none'}

      stroke="currentColor"

      strokeWidth="2"

      aria-hidden

    >

      <path d="M12 17.5L6 21l1.5-7L2 9h7L12 2l3 7h7l-5.5 5 1.5 7z" />

    </svg>

  )

}



function IconGames({ active }) {

  return (

    <svg

      className={`h-[22px] w-[22px] transition-colors ${active ? 'text-coral' : 'text-ink-faint'}`}

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="2"

      aria-hidden

    >

      <path d="M6 12h4v4H6zM14 8h4v8h-4z" />

      <rect x="3" y="3" width="18" height="18" rx="3" />

    </svg>

  )

}



function IconChat({ active }) {

  return (

    <svg

      className={`h-[22px] w-[22px] transition-colors ${active ? 'text-coral' : 'text-ink-faint'}`}

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="2"

      aria-hidden

    >

      <path d="M21 12a8 8 0 0 1-8 8H8l-5 3v-3a8 8 0 1 1 18-8z" />

    </svg>

  )

}



function IconSettings({ active }) {

  return (

    <svg

      className={`h-[22px] w-[22px] transition-colors ${active ? 'text-coral' : 'text-ink-faint'}`}

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="2"

      aria-hidden

    >

      <circle cx="12" cy="12" r="3" />

      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />

    </svg>

  )

}



function IconAdd({ active }) {

  return (

    <svg

      className={`h-[22px] w-[22px] transition-colors ${active ? 'text-coral' : 'text-ink-faint'}`}

      viewBox="0 0 24 24"

      fill="none"

      stroke="currentColor"

      strokeWidth="2"

      aria-hidden

    >

      <path d="M12 5v14M5 12h14" />

    </svg>

  )

}



function NavItem({ to, end, active, children }) {

  return (

    <NavLink

      to={to}

      end={end}

      className={({ isActive }) =>

        `${linkCls} ${isActive || active ? 'bg-coral-light text-coral' : 'hover:bg-surface-hover'}`

      }

    >

      {children}

    </NavLink>

  )

}



export default function BottomNav() {

  const { pathname } = useLocation()

  const chatActive = pathname.startsWith('/chat')

  const situationMatch = pathname.match(/^\/s\/([^/]+)/)

  const contextSituationId = situationMatch?.[1] || null

  const [addMenuOpen, setAddMenuOpen] = useState(false)

  const [translateOpen, setTranslateOpen] = useState(false)

  const [photoOpen, setPhotoOpen] = useState(false)

  const [prefill, setPrefill] = useState('')



  useEffect(() => {

    function handleOpenTranslate(event) {

      setPrefill(event?.detail?.text || '')

      setAddMenuOpen(false)

      setPhotoOpen(false)

      setTranslateOpen(true)

    }

    function handleOpenPhoto(event) {

      setAddMenuOpen(false)

      setTranslateOpen(false)

      setPhotoOpen(true)

    }

    window.addEventListener('open-translate-bar', handleOpenTranslate)

    window.addEventListener('open-add-photo', handleOpenPhoto)

    return () => {

      window.removeEventListener('open-translate-bar', handleOpenTranslate)

      window.removeEventListener('open-add-photo', handleOpenPhoto)

    }

  }, [])



  return (

    <nav

      className="pointer-events-none fixed bottom-0 left-0 right-0 z-40 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]"

      aria-label="Main"

    >

      <div

        className="pointer-events-auto mx-auto flex max-w-lg gap-0.5 rounded-2xl border border-border/90 bg-surface/95 px-1 py-1 backdrop-blur-md"

        style={{ boxShadow: 'var(--shadow-nav)' }}

      >

        <NavItem to="/" end>

          {({ isActive }) => (

            <>

              <IconHome active={isActive} />

              Home

            </>

          )}

        </NavItem>

        <NavItem to="/favourites">

          {({ isActive }) => (

            <>

              <IconStar active={isActive} />

              Favs

            </>

          )}

        </NavItem>

        <NavItem to="/games">

          {({ isActive }) => (

            <>

              <IconGames active={isActive} />

              Games

            </>

          )}

        </NavItem>

        <NavItem to="/chat" active={chatActive}>

          <>

            <IconChat active={chatActive} />

            Chat

          </>

        </NavItem>

        <button

          type="button"

          onClick={() => setAddMenuOpen(true)}

          className={`${linkCls} hover:bg-surface-hover`}

        >

          <IconAdd active={false} />

          Add

        </button>

        <NavItem to="/settings">

          {({ isActive }) => (

            <>

              <IconSettings active={isActive} />

              Settings

            </>

          )}

        </NavItem>

      </div>

      {addMenuOpen ? (

        <div

          className="pointer-events-auto modal-backdrop"

          onClick={() => setAddMenuOpen(false)}

        >

          <div

            className="fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] left-0 right-0 mx-auto w-full max-w-lg px-4"

            onClick={(e) => e.stopPropagation()}

          >

            <div className="card overflow-hidden">

              <button

                type="button"

                onClick={() => {

                  setAddMenuOpen(false)

                  setPhotoOpen(true)

                }}

                className="flex w-full items-center gap-3 border-b border-border px-4 py-3.5 text-left transition-colors hover:bg-surface-hover"

              >

                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral-light text-xl" aria-hidden>

                  📷

                </span>

                <span>

                  <span className="block text-sm font-semibold text-ink">Add photo</span>

                  <span className="block text-xs text-ink-muted">

                    Camera or library, then label in Chinese or English

                  </span>

                </span>

              </button>

              <button

                type="button"

                onClick={() => {

                  setAddMenuOpen(false)

                  setTranslateOpen(true)

                }}

                className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-hover"

              >

                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral-light text-xl" aria-hidden>

                  ✏️

                </span>

                <span>

                  <span className="block text-sm font-semibold text-ink">Type or paste</span>

                  <span className="block text-xs text-ink-muted">

                    Translate and enrich without a photo

                  </span>

                </span>

              </button>

            </div>

          </div>

        </div>

      ) : null}

      <AddPhotoFlow

        open={photoOpen}

        defaultSituationId={contextSituationId}

        onClose={() => setPhotoOpen(false)}

      />

      <TranslateBar

        key={`${translateOpen}-${prefill}`}

        open={translateOpen}

        onClose={() => {

          setTranslateOpen(false)

          setPrefill('')

        }}

        prefill={prefill}

        onOpenPhoto={() => {

          setTranslateOpen(false)

          setPrefill('')

          setPhotoOpen(true)

        }}

      />

    </nav>

  )

}

