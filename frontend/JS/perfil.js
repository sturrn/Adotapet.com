function mostrarErro(error) {
    if (error.status === 401) {
        location.href = "login.html"
    } else {
        alert(error.message)
    }
}


