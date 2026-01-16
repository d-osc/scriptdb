import { DomNode } from 'elit'
import App from './App'
import './styles'

const domNode = new DomNode()
domNode.render('#root', App())
