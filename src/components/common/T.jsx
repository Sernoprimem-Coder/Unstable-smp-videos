import useT from '../../hooks/useT';

// <T>English text</T> -> translated when the language is Arabic.
export default function T({ children }) {
  const t = useT();
  return typeof children === 'string' ? t(children) : children;
}
