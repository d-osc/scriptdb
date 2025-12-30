import { DomNode } from 'elit'
import App from './App'
import './index.css'
import './styles'

const domNode = new DomNode()
domNode.render('#root', App())
