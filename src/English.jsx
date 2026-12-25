import React from 'react'
import latin from '../data/names.json'

// 中文旁边的小号英文，没有就什么也不显示。
export const En=({children})=>children?<i className="en" lang="en">{children}</i>:null
export {latin}
