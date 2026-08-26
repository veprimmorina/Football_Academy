import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { chatApi, usersApi, playersApi  } from '../api/endpoints'
import { apiError } from '../api/client'
import { Spinner, PageHeader, Modal } from '../components/ui/Common'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../auth/AuthContext'
import { fmtTime, fmtChatDateDivider, initials } from '../lib/format'

export default function Chat() {
  const toast = useToast()
  const { user, hasRole } = useAuth()
  const location = useLocation()

  const [convos, setConvos] = useState(null)
  const [active, setActive] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [modal, setModal] = useState(false)

  const endRef = useRef(null)

  const loadConvos = () => chatApi.conversations().then(setConvos)

  useEffect(() => {
    loadConvos()
  }, [])

  useEffect(() => {
    if (convos && location.state?.openConversationId) {
      const target = convos.find(
        (c) => c.id === location.state.openConversationId
      )

      if (target) setActive(target)
    }
  }, [convos, location.state])

  useEffect(() => {
    if (!active) return

    let on = true

    const load = () =>
      chatApi.messages(active.id)
        .then((m) => on && setMessages(m))

    load()

    const t = setInterval(load, 5000)

    return () => {
      on = false
      clearInterval(t)
    }

  }, [active])


  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: 'smooth'
    })
  }, [messages])


  const send = async (e) => {
    e.preventDefault()

    if (!text.trim()) return

    const body = text
    setText('')

    try {

      const m = await chatApi.send({
        conversationId: active.id,
        body,
        attachmentUrl:null
      })

      setMessages((x)=>[...x,m])

    } catch(err){
      toast.error(apiError(err))
    }
  }


  if(!convos)
    return <Spinner/>


  return (
    <div>

      <PageHeader
        title="Mesazhet"
        subtitle="Komunikim me trajnerët dhe prindërit"
        icon="fa-comments"
        actions={
          <button
            className="btn btn-primary btn-sm"
            onClick={()=>setModal(true)}
          >
            <i className="fa-solid fa-plus"/>
            Bisedë e re
          </button>
        }
      />


      <div className="chat-shell card">


        <div className={`chat-list ${active ? 'hide-mobile':''}`}>

          {
          convos.length===0 ?

          <p className="text-muted text-sm chat-empty">
            Pa biseda ende.
          </p>

          :

          convos.map((c)=>(

            <div
              key={c.id}
              onClick={()=>setActive(c)}
              className="chat-item"
              style={{
                background:
                active?.id===c.id
                ?
                'var(--primary-50)'
                :
                'transparent'
              }}
            >

              {
              c.type==='Direct' && c.otherParticipantPhotoUrl

              ?

              <img
                src={c.otherParticipantPhotoUrl}
                className="avatar avatar-sm"
                style={{
                  objectFit:'cover',
                  borderRadius:'50%'
                }}
              />

              :

              <div className="avatar avatar-sm">
                {
                initials(
                  c.type==='Direct'
                  &&
                  c.otherParticipantName
                  ?
                  c.otherParticipantName
                  :
                  c.title || 'Bisedë'
                )
                }
              </div>

              }


              <div className="chat-info">

                <div className="chat-name">
                  {
                  c.type==='Direct'
                  &&
                  c.otherParticipantName
                  ?
                  c.otherParticipantName
                  :
                  c.title ||
                  (c.type==='Group'
                  ?
                  'Grup'
                  :
                  'Bisedë')
                  }
                </div>


                <div className="text-xs text-muted chat-last">

                  {
                  c.lastMessage ||
                  'Pa mesazhe'
                  }

                </div>

              </div>


              {
              c.unreadCount>0 &&
              <span className="badge badge-gold">
                {c.unreadCount}
              </span>
              }


            </div>

          ))

          }


        </div>



        <div className={`chat-window ${!active?'hide-mobile':''}`}>



          {
          !active ?

          <div className="chat-placeholder">
            Zgjidh një bisedë
          </div>


          :

          <>


          <div className="chat-header">

            <button
              className="mobile-back"
              onClick={()=>setActive(null)}
            >
              <i className="fa-solid fa-arrow-left"/>
            </button>


            {
            active.type==='Direct'
            &&
            active.otherParticipantName
            ?
            active.otherParticipantName
            :
            active.title || 'Bisedë'
            }


          </div>
                    <div className="chat-messages">

            {
            messages.map((m, i) => {
  const mine = m.senderUserId === user.id

  const showHeader =
    !mine &&
    m.senderName &&
    m.senderUserId !== messages[i - 1]?.senderUserId

  const prev = messages[i - 1]

  const showDateDivider =
    !prev ||
    new Date(prev.sentAt).toDateString() !==
      new Date(m.sentAt).toDateString()

  return (
    <>
      {showDateDivider && (
        <div key={`date-${m.id}`} className="chat-date-divider">
          <span style={{
      display: 'block',
      width: 'fit-content',
      margin: '0 auto',
      color: '#161515',
      padding: '6px 18px',
      borderRadius: '999px',
      fontWeight: 900,
      fontSize: '0.85rem'
    }}>{fmtChatDateDivider(m.sentAt)}</span>
        </div>
      )}

      <div
        key={m.id}
        className="message-row"
        style={{
          alignItems: mine ? 'flex-end' : 'flex-start'
        }}
      >
        {showHeader && (
          <div className="sender-header">
            {m.senderPhotoUrl ? (
              <img
                src={m.senderPhotoUrl}
                alt=""
                className="sender-photo"
              />
            ) : (
              <div className="avatar avatar-sm">
                {initials(m.senderName)}
              </div>
            )}

            <div>
              <span className="sender-name">
                {m.senderName}
              </span>

              {m.senderTitle && (
                <span className="sender-title">
                  {m.senderTitle}
                </span>
              )}
            </div>
          </div>
        )}

        <div
          className={`message-bubble ${
            mine ? 'mine' : 'other'
          }`}
        >
          <div className="message-text">
            {m.body}
          </div>

          <div className="message-time">
            {fmtTime(m.sentAt)}
          </div>
        </div>
      </div>
    </>
  )
})

            }


            <div ref={endRef}/>

          </div>



          <form
            onSubmit={send}
            className="chat-input"
          >

            <input
              className="input"
              placeholder="Shkruaj një mesazh..."
              value={text}
              onChange={(e)=>setText(e.target.value)}
            />


            <button className="btn btn-primary">

              <i className="fa-solid fa-paper-plane"/>

            </button>


          </form>



          </>

          }


        </div>



      </div>



      <NewConvoModal
        open={modal}
        canPickRole={hasRole('Admin','Trainer')}
        canChatCoach={!hasRole('Admin','Trainer')}
        onClose={()=>setModal(false)}
        onDone={(c)=>{
          setModal(false)
          loadConvos()
          setActive(c)
        }}
        toast={toast}
      />


    </div>
  )
}



function NewConvoModal({
  open,
  canPickRole,
  canChatCoach,
  onClose,
  onDone,
  toast
}){

  const [people,setPeople]=useState([])
  const [role,setRole]=useState('Trainer')
  const [sel,setSel]=useState([])
  const [title,setTitle]=useState('')
  const [busy,setBusy]=useState(false)


  useEffect(()=>{

  if(!open) return

  if(canChatCoach){

    playersApi
      .chatCoach()
      .then((data)=>setPeople(data))
      .catch(()=>setPeople([]))

    return
  }


  usersApi
    .byRole(role)
    .then(setPeople)
    .catch(()=>setPeople([]))


},[open, role, canChatCoach])


  const toggle=(id)=>
    setSel(s=>
      s.includes(id)
      ?
      s.filter(x=>x!==id)
      :
      [...s,id]
    )


  const submit=async(e)=>{

    e.preventDefault()

    if(!sel.length)
      return


    setBusy(true)

    try{

      const c = await chatApi.start({

        type:
        sel.length>1
        ?
        'Group'
        :
        'Direct',

        title:title||null,

        ageGroupId:null,

        participantUserIds:sel

      })


      toast.success('Biseda u krijua.')

      onDone(c)


    }
    catch(err){

      toast.error(apiError(err))

    }
    finally{

      setBusy(false)

    }

  }



  return (

    <Modal
      open={open}
      onClose={onClose}
      title="Bisedë e re"
    >

      <form onSubmit={submit}>


      {
      canPickRole &&

      <div className="field">

        <label className="label">
          Kërko
        </label>


        <select
          className="select"
          value={role}
          onChange={(e)=>{
            setRole(e.target.value)
            setSel([])
          }}
        >

          <option value="Trainer">
            Trajnerë
          </option>

          <option value="Parent">
            Prindër
          </option>

          <option value="Admin">
            Administratorë
          </option>


        </select>

      </div>

      }



      <div className="field">

        <label className="label">
          Titulli (opsional)
        </label>


        <input
          className="input"
          value={title}
          onChange={(e)=>setTitle(e.target.value)}
        />

      </div>



      <div className="field">

        <label className="label">
          Pjesëmarrësit
        </label>


        <div className="participants">


        {
        people.length===0

        ?

        <p className="text-muted text-sm">
          Pa përdorues.
        </p>

        :

        people.map(u=>(

          <label
            key={u.id}
            className="participant"
          >

            <input
              type="checkbox"
              checked={sel.includes(u.id)}
              onChange={()=>toggle(u.id)}
            />


            <span>
              {u.fullName}
            </span>


            <span className="text-xs text-muted">
              {u.email}
            </span>


          </label>

        ))

        }


        </div>


      </div>



      <button
        className="btn btn-primary btn-block"
        disabled={busy || !sel.length}
      >

        {
        busy
        ?
        '...'
        :
        'Fillo bisedën'
        }

      </button>


      </form>


    </Modal>

  )

}