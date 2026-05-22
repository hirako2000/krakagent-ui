import { toast } from 'vue-sonner'

export function useToast() {
  const show = (title, description, type = 'success') => {
    switch (type) {
      case 'success':
        toast.success(title, { description })
        break
      case 'error':
        toast.error(title, { description })
        break
      case 'info':
        toast.info(title, { description })
        break
      case 'warning':
        toast.warning(title, { description })
        break
      default:
        toast(title, { description })
    }
  }

  const showPromise = (promise, messages) => {
    return toast.promise(promise, {
      loading: messages.loading || 'Loading...',
      success: messages.success || 'Success!',
      error: messages.error || 'Something went wrong'
    })
  }

  const dismiss = (id) => {
    toast.dismiss(id)
  }

  const dismissAll = () => {
    toast.dismiss()
  }

  return {
    show,
    showPromise,
    dismiss,
    dismissAll
  }
}