// First-person reactions. Times are relative to the actual hit, not the button.
export function say(d,age,caught,run){
  if(caught!==null){
    if(age-caught<1)return ''
    if(age-caught>5.5)return ''
    if(d>=1000)return 'I regret the metric system.'
    if(d>=5)return run>10?'I should’ve taken the stairs.':'Good news. I live on the waterfront.'
    return d>=1?'I’m commuting by current now.':'There goes my left shoe.'
  }
  if(d>=5){
    if(age<3)return d>=1000?'That’s not a cloud.':'I think I’ve angered the tap.'
    if(age<5.5)return 'Legs, this is your moment!'
    return ''
  }
  if(age<.4||age>3.6)return ''
  if(d<.0005)return 'Is it raining or did someone sneeze?'
  if(d<=.002)return 'Lovely weather for a duck.'
  if(d<=.006)return 'My socks have filed a complaint.'
  if(d<.06)return 'Who put the sky on hard mode?'
  if(d<.18)return 'The sky is throwing water balloons!'
  if(d<.5)return 'I needed a shower. Singular.'
  if(d<1)return 'Should’ve brought a kayak.'
  return 'That drop has its own postcode.'
}
