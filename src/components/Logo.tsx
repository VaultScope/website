import { twMerge } from 'tailwind-merge';

/** The official VaultScope lockup, in the variant for the current theme. */
export const Logo = ({ className = '', imgClassName = '' }: { className?: string; imgClassName?: string }) => (
  <span className={twMerge('inline-flex items-center select-none shrink-0', className)}>
    <img
      src="/logos/vaultscope-lockup-dark.png"
      alt="VaultScope"
      width={1705}
      height={370}
      className={twMerge('h-[24px] w-auto aspect-[1705/370] hidden dark:block object-contain shrink-0', imgClassName)}
    />
    <img
      src="/logos/vaultscope-lockup-light.png"
      alt="VaultScope"
      width={1705}
      height={370}
      className={twMerge('h-[24px] w-auto aspect-[1705/370] block dark:hidden object-contain shrink-0', imgClassName)}
    />
  </span>
);
