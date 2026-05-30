import Image from 'next/image';
import Link from 'next/link';
import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import gradient from '@/assets/images/gradient1.png';

const buttonVariants = cva(
  'relative cursor-pointer inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap transition-all outline-none select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        navbar: 'text-base-900 hover:hue-rotate-15 rounded-full transition-all duration-300',
        sidebar: 'bg-transparent hover:bg-base-100 rounded-full transition-all duration-300',
        primary:
          'bg-primary-500 text-base-950 hover:opacity-90 rounded-full transition-all duration-300',
        outline:
          'border border-base-200 bg-transparent text-base-900 hover:bg-base-100 rounded-full transition-all duration-300',
      },
      size: {
        navbar: 'font-semibold h-9 px-6 text-sm gap-1.5',
        icon: 'font-semibold h-10 w-10 text-sm',
        sm: 'h-8 px-3 text-sm gap-1.5',
        md: 'font-semibold h-10 px-6 text-sm gap-2',
        lg: 'h-12 px-6 text-base-50 gap-2.5',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

type ButtonVariantProps = VariantProps<typeof buttonVariants>;

interface ButtonContentProps {
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  variant?: ButtonVariantProps['variant'];
  children?: React.ReactNode;
}

function ButtonContent({ icon, iconPosition = 'left', variant, children }: ButtonContentProps) {
  return (
    <>
      {icon && iconPosition === 'left' && icon}
      {children && <span className="relative z-20">{children}</span>}
      {icon && iconPosition === 'right' && icon}
      {variant === 'navbar' && (
        <Image
          alt="background abstract"
          src={gradient}
          placeholder="blur"
          fill
          sizes="100px"
          className="z-10 object-cover rounded-full absolute inset-0"
        />
      )}
    </>
  );
}

type ButtonProps = ButtonPrimitive.Props &
  ButtonVariantProps & {
    icon?: React.ReactNode;
    iconPosition?: 'left' | 'right';
    href?: string;
  };

function Button({
  className,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  href,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, className }));
  const content = (
    <ButtonContent icon={icon} iconPosition={iconPosition} variant={variant}>
      {children}
    </ButtonContent>
  );

  if (href && !disabled) {
    return (
      <Link
        href={href}
        data-slot="button"
        className={classes}
        {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {content}
      </Link>
    );
  }

  return (
    <ButtonPrimitive data-slot="button" className={classes} disabled={disabled} {...props}>
      {content}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants };
