import { DomNode } from 'elit'
import App from './App'
import './index.css'

const domNode = new DomNode()
domNode.render('#root', App())
