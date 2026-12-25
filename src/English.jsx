import React from 'react'
import latin from '../data/names.json'
import {en} from './lang'

// 中文版里中文旁边的小号英文。没有英文、或正在看英文版时不显示。
export const En=({children})=>children&&!en?<i className="en" lang="en">{children}</i>:null
export {latin}
